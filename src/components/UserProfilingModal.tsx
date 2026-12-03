import React, { useState } from 'react';
import { UserProfile, UserRole } from '../types';
import { 
  Users, 
  UserPlus, 
  ShieldCheck, 
  Trash2, 
  Edit3, 
  Check, 
  X, 
  Building, 
  Mail, 
  Key, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  ArrowRight
} from 'lucide-react';

interface UserProfilingModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: UserProfile[];
  onAddProfile: (profile: Omit<UserProfile, 'id' | 'createdAt'>) => void;
  onUpdateRole: (profileId: string, newRole: UserRole) => void;
  onUpdateProfile?: (updatedProfile: UserProfile) => void;
  onDeleteProfile: (profileId: string) => void;
  onSelectUserForSession: (profile: UserProfile) => void;
  onUpdatePassword?: (profileId: string, newPassword: string) => void;
  currentUserEmail?: string;
  canSwitchProfiles?: boolean;
}

export const UserProfilingModal: React.FC<UserProfilingModalProps> = ({
  isOpen,
  onClose,
  profiles,
  onAddProfile,
  onUpdateRole,
  onUpdateProfile,
  onDeleteProfile,
  onSelectUserForSession,
  onUpdatePassword,
  currentUserEmail,
  canSwitchProfiles = false
}) => {
  const [activeTab, setActiveTab] = useState<'list' | 'add' | 'matrix'>('list');

  // Password editing state
  const [editingPasswordProfileId, setEditingPasswordProfileId] = useState<string | null>(null);
  const [editingPasswordValue, setEditingPasswordValue] = useState<string>('');

  // Operator anagrafica editing state
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editBuilding, setEditBuilding] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('referente');
  const [editDescription, setEditDescription] = useState('');

  // New profile form state
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('LorenaMagazzino2026!');
  const [newRole, setNewRole] = useState<UserRole>('referente');
  const [newBuilding, setNewBuilding] = useState('Sede Centrale Cittadella');
  const [newDescription, setNewDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const email = newEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      setErrorMsg('Inserisci un indirizzo email istituzionale valido.');
      return;
    }

    if (email === 'acquisti@isisleopoldo2dilorena.edu.it' || email === 'acquisti@leopoldo2dilorena.edu.it') {
      setErrorMsg('Questo indirizzo generico non esiste. Inserisci un profilo reale nome.cognome@isisleopoldo2dilorena.edu.it');
      return;
    }

    const [localPart, domain] = email.split('@');
    if (domain !== 'leopoldo2dilorena.edu.it' && domain !== 'isisleopoldo2dilorena.edu.it') {
      setErrorMsg('Accesso ristretto: l\'indirizzo deve appartenere al dominio @isisleopoldo2dilorena.edu.it');
      return;
    }

    if (!/^[a-z0-9]+(\.[a-z0-9]+)+$/.test(localPart || '')) {
      setErrorMsg('Formato richiesto: nome.cognome@isisleopoldo2dilorena.edu.it');
      return;
    }

    if (profiles.some(p => p.email.toLowerCase() === email)) {
      setErrorMsg('Esiste già un profilo registrato con questa email.');
      return;
    }

    const roleTitles: Record<UserRole, string> = {
      referente: 'Referente di Magazzino',
      ufficio_acquisti: 'Assistente Ufficio Acquisti',
      dsga: 'DSGA (Direttore Servizi Gen. e Amm.)',
      ds: 'Dirigente Scolastico (DS)',
      editor: 'Editor & Amministratore Globale'
    };

    const roleBadges: Record<UserRole, string> = {
      referente: 'Magazzino & Logistica',
      ufficio_acquisti: 'Ufficio Acquisti & MePA',
      dsga: 'Direzione & Approvazione Spese',
      ds: 'Dirigenza Scolastica • Legale Rappresentante',
      editor: 'Editor • Controllo Completo'
    };

    const avatarColors = ['bg-indigo-600', 'bg-emerald-600', 'bg-blue-600', 'bg-purple-700', 'bg-teal-600', 'bg-amber-600'];
    const randomAvatar = avatarColors[Math.floor(Math.random() * avatarColors.length)];

    onAddProfile({
      name: newName.trim() || email.split('@')[0],
      email,
      password: newPassword.trim() || 'LorenaMagazzino2026!',
      role: newRole,
      roleTitle: roleTitles[newRole],
      roleBadge: roleBadges[newRole],
      avatarBg: randomAvatar,
      description: newDescription.trim() || `Operatore autorizzato per il plesso ${newBuilding}.`,
      building: newBuilding
    });

    // Reset form
    setNewEmail('');
    setNewName('');
    setNewPassword('LorenaMagazzino2026!');
    setNewDescription('');
    setActiveTab('list');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Profilazione Utenti & Ruoli Scuola
              </h3>
              <p className="text-[11px] text-slate-500">
                Assegna i ruoli operativi al personale dell'Istituto (@isisleopoldo2dilorena.edu.it)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="px-6 pt-3 flex space-x-2 border-b border-slate-200 bg-white">
          <button
            onClick={() => setActiveTab('list')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeTab === 'list'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Personale Profilato ({profiles.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('add')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeTab === 'add'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Profila Nuovo Collega</span>
          </button>

          <button
            onClick={() => setActiveTab('matrix')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 flex items-center space-x-1.5 transition-colors ${
              activeTab === 'matrix'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Matrice Permessi</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
          {activeTab === 'list' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[11px] text-slate-500 pb-1">
                <span>Elenco operatori abilitati all'accesso con account istituzionale Google</span>
                <button
                  onClick={() => setActiveTab('add')}
                  className="font-bold text-indigo-600 hover:text-indigo-800 flex items-center space-x-1"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Aggiungi Operatore</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {profiles.map((profile) => {
                  const isCurrent = currentUserEmail?.toLowerCase() === profile.email.toLowerCase();

                  return (
                    <div
                      key={profile.id}
                      className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${
                        isCurrent 
                          ? 'bg-indigo-50/70 border-indigo-300 shadow-2xs' 
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start space-x-3 min-w-0">
                        <div className={`w-9 h-9 rounded-lg ${profile.avatarBg} text-white font-bold flex items-center justify-center shrink-0 mt-0.5 shadow-2xs text-xs`}>
                          {profile.name.charAt(0)}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-slate-900 text-xs truncate">
                              {profile.name}
                            </span>
                            {isCurrent && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-indigo-600 text-white">
                                Tu
                              </span>
                            )}
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              profile.role === 'editor'
                                ? 'bg-rose-100 text-rose-900 border border-rose-300 font-extrabold shadow-2xs'
                                : profile.role === 'ds'
                                ? 'bg-purple-100 text-purple-900 border border-purple-200'
                                : profile.role === 'dsga'
                                ? 'bg-indigo-100 text-indigo-800'
                                : profile.role === 'ufficio_acquisti'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}>
                              {profile.roleTitle}
                            </span>
                          </div>

                          <div className="flex items-center space-x-2 text-[11px] text-slate-500 font-mono mt-0.5">
                            <Mail className="w-3 h-3 text-slate-400" />
                            <span>{profile.email}</span>
                            {profile.building && (
                              <>
                                <span className="text-slate-300">•</span>
                                <span className="font-sans text-slate-600">{profile.building}</span>
                              </>
                            )}
                          </div>

                          <div className="flex items-center space-x-2 text-[10px] text-slate-500 font-mono mt-1">
                            <Key className="w-3 h-3 text-slate-400" />
                            <span>Password:</span>
                            <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 font-bold">
                              {profile.password || 'LorenaMagazzino2026!'}
                            </span>
                            {profile.isTemporaryPassword && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-sans font-bold text-[9px]">
                                Temporanea da cambiare
                              </span>
                            )}
                          </div>

                          {editingPasswordProfileId === profile.id && (
                            <div className="mt-2 p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center space-x-2">
                              <input
                                type="text"
                                value={editingPasswordValue}
                                onChange={(e) => setEditingPasswordValue(e.target.value)}
                                placeholder="Nuova password o temporanea"
                                className="px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono focus:ring-1 focus:ring-indigo-500"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingPasswordValue.trim() && onUpdatePassword) {
                                    onUpdatePassword(profile.id, editingPasswordValue.trim());
                                  }
                                  setEditingPasswordProfileId(null);
                                }}
                                className="px-2 py-1 bg-indigo-600 text-white rounded text-[11px] font-bold"
                              >
                                Salva
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingPasswordProfileId(null)}
                                className="px-2 py-1 text-slate-500 text-[11px]"
                              >
                                Annulla
                              </button>
                            </div>
                          )}

                          {editingProfileId === profile.id && (
                            <div className="mt-2.5 p-3 bg-amber-50/80 border border-amber-300 rounded-xl space-y-2.5">
                              <div className="text-[11px] font-bold text-amber-950 flex items-center space-x-1.5">
                                <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                                <span>Modifica Anagrafica Operatore</span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                                    Nome e Cognome *
                                  </label>
                                  <input
                                    type="text"
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-amber-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                                    Email Istituzionale *
                                  </label>
                                  <input
                                    type="email"
                                    value={editEmail}
                                    onChange={(e) => setEditEmail(e.target.value)}
                                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono focus:ring-1 focus:ring-amber-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                                    Plesso / Sede Operativa
                                  </label>
                                  <input
                                    type="text"
                                    value={editBuilding}
                                    onChange={(e) => setEditBuilding(e.target.value)}
                                    placeholder="es. plesso Cittadella / Sede Via Meda"
                                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-amber-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                                    Ruolo Workflow
                                  </label>
                                  <select
                                    value={editRole}
                                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-amber-500"
                                  >
                                    <option value="editor">Editor (Controllo Completo)</option>
                                    <option value="referente">Referente Magazzino</option>
                                    <option value="ufficio_acquisti">Ufficio Acquisti</option>
                                    <option value="dsga">DSGA</option>
                                    <option value="ds">Dirigente Scolastico (DS)</option>
                                  </select>
                                </div>
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                                  Mansione / Descrizione
                                </label>
                                <input
                                  type="text"
                                  value={editDescription}
                                  onChange={(e) => setEditDescription(e.target.value)}
                                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-amber-500"
                                />
                              </div>
                              <div className="flex items-center justify-end space-x-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingProfileId(null)}
                                  className="px-2.5 py-1 text-slate-600 hover:bg-slate-200/70 rounded-lg text-[11px] font-semibold cursor-pointer"
                                >
                                  Annulla
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const normalizedEmail = editEmail.trim().toLowerCase();
                                    const [localPart, domain] = normalizedEmail.split('@');
                                    if (
                                      !editName.trim() ||
                                      !normalizedEmail ||
                                      normalizedEmail === 'acquisti@isisleopoldo2dilorena.edu.it' ||
                                      normalizedEmail === 'acquisti@leopoldo2dilorena.edu.it' ||
                                      (domain !== 'isisleopoldo2dilorena.edu.it' && domain !== 'leopoldo2dilorena.edu.it') ||
                                      !/^[a-z0-9]+(\.[a-z0-9]+)+$/.test(localPart || '')
                                    ) {
                                      return;
                                    }
                                    const roleTitles: Record<UserRole, string> = {
                                      referente: 'Magazziniere',
                                      ufficio_acquisti: 'Assistente Amministrativo (Ufficio Acquisti)',
                                      dsga: 'DSGA (Direttore Servizi Gen. e Amm.)',
                                      ds: 'Dirigente Scolastico (DS)',
                                      editor: 'Editor & Amministratore Globale'
                                    };
                                    const roleBadges: Record<UserRole, string> = {
                                      referente: 'Magazzino & Scorte',
                                      ufficio_acquisti: 'Ufficio Acquisti • Ordini & CIG',
                                      dsga: 'Direzione & Approvazione Spese',
                                      ds: 'Dirigenza Scolastica • Legale Rappresentante',
                                      editor: 'Editor • Controllo Completo'
                                    };
                                    if (onUpdateProfile) {
                                      onUpdateProfile({
                                        ...profile,
                                        name: editName.trim(),
                                        email: normalizedEmail,
                                        building: editBuilding.trim() || 'plesso Cittadella',
                                        role: editRole,
                                        roleTitle:
                                          editRole === profile.role
                                            ? profile.roleTitle
                                            : roleTitles[editRole],
                                        roleBadge:
                                          editRole === profile.role
                                            ? profile.roleBadge
                                            : roleBadges[editRole],
                                        description: editDescription.trim() || profile.description,
                                        isEditor: editRole === 'editor',
                                        hasFullControl: editRole === 'editor',
                                        _editedAt: new Date().toISOString()
                                      });
                                    } else if (editRole !== profile.role) {
                                      onUpdateRole(profile.id, editRole);
                                    }
                                    setEditingProfileId(null);
                                  }}
                                  className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-bold flex items-center space-x-1 cursor-pointer shadow-2xs"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Salva Anagrafica</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Role change dropdown and actions */}
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          id={`btn-edit-profile-${profile.id}`}
                          onClick={() => {
                            if (editingProfileId === profile.id) {
                              setEditingProfileId(null);
                            } else {
                              setEditingProfileId(profile.id);
                              setEditName(profile.name);
                              setEditEmail(profile.email);
                              setEditBuilding(profile.building || 'plesso Cittadella');
                              setEditRole(profile.role);
                              setEditDescription(profile.description || '');
                            }
                          }}
                          className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-lg text-xs font-bold border border-amber-300 transition-colors flex items-center space-x-1 cursor-pointer"
                          title="Modifica nome, email, plesso o ruolo in anagrafica"
                        >
                          <Edit3 className="w-3 h-3 text-amber-700" />
                          <span>Modifica</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingPasswordProfileId(profile.id);
                            setEditingPasswordValue(profile.password || 'LorenaMagazzino2026!');
                          }}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium border border-slate-300 transition-colors flex items-center space-x-1 cursor-pointer"
                          title="Modifica o resetta password per questo utente"
                        >
                          <Key className="w-3 h-3 text-slate-500" />
                          <span>Password</span>
                        </button>

                        <select
                          value={profile.role}
                          onChange={(e) => onUpdateRole(profile.id, e.target.value as UserRole)}
                          className="px-2 py-1 border border-slate-300 rounded-lg text-xs bg-white text-slate-700 font-medium focus:ring-2 focus:ring-indigo-500"
                          title="Cambia Ruolo"
                        >
                          <option value="editor">Editor (Controllo Completo)</option>
                          <option value="referente">Referente Magazzino</option>
                          <option value="ufficio_acquisti">Ufficio Acquisti</option>
                          <option value="dsga">DSGA</option>
                          <option value="ds">Dirigente Scolastico (DS)</option>
                        </select>

                        {currentUserEmail && profile.email.toLowerCase() === currentUserEmail.toLowerCase() ? (
                          <span className="px-2 py-1 bg-emerald-50 text-emerald-700 rounded-lg font-bold text-xs border border-emerald-200">
                            Attivo
                          </span>
                        ) : canSwitchProfiles ? (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectUserForSession(profile);
                              onClose();
                            }}
                            className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-bold text-xs border border-indigo-200 transition-colors cursor-pointer"
                            title="Passa ad operare con questo profilo (abilitato per DS e DSGA)"
                          >
                            Passa a Profilo
                          </button>
                        ) : (
                          <span
                            className="px-2 py-1 bg-slate-50 text-slate-400 rounded-lg text-[11px] border border-slate-200"
                            title="Solo il Dirigente Scolastico (DS) e il DSGA possono effettuare lo switch tra profili. Per accedere con questo account occorre effettuare il Log Out."
                          >
                            Richiede Log Out
                          </span>
                        )}

                        {profiles.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteProfile(profile.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Elimina Profilo"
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
          )}

          {activeTab === 'add' && (
            <form onSubmit={handleCreateProfile} className="space-y-4 max-w-xl mx-auto">
              <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-slate-700">
                <p className="font-bold text-indigo-900 text-xs mb-1">Come funziona la profilazione a scuola?</p>
                <p className="text-[11px] leading-relaxed">
                  Inserendo l'indirizzo email <code>@leopoldo2dilorena.edu.it</code> del collega e assegnando il ruolo, la persona potrà accedere direttamente con la propria posta istituzionale della scuola ed eseguire le operazioni previste per la sua mansione.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Email Istituzionale (@leopoldo2dilorena.edu.it) *
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="nome.cognome@leopoldo2dilorena.edu.it"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nome e Cognome *
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="es. Referente Plesso / Docente Incaricato"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Password Iniziale per l'Account Scolastico *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="es. LorenaMagazzino2026!"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Questa password permetterà al collega di effettuare il login su Magazzino Lorena.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Ruolo Operativo *
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-indigo-500 font-semibold"
                  >
                    <option value="editor">Editor (Controllo Completo & Modifica App)</option>
                    <option value="referente">Referente di Magazzino</option>
                    <option value="ufficio_acquisti">Assistente Ufficio Acquisti</option>
                    <option value="dsga">DSGA</option>
                    <option value="ds">Dirigente Scolastico (DS)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Plesso / Sede di Riferimento
                  </label>
                  <select
                    value={newBuilding}
                    onChange={(e) => setNewBuilding(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Sede Centrale Cittadella">Sede Centrale Cittadella</option>
                    <option value="Sede Via Meda">Sede Via Meda</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Note / Mansione
                </label>
                <input
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="es. Gestione materiale didattico e cancelleria piano terra"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('list')}
                  className="px-3.5 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-xs flex items-center space-x-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Salva e Abilita Operatore</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'matrix' && (
            <div className="space-y-4">
              <p className="text-slate-600 text-xs">
                Riepilogo dei permessi operativi previsti dalla normativa e dal regolamento di contabilità scolastica (D.I. 129/2018):
              </p>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                      <th className="p-3">Attività Operativa</th>
                      <th className="p-3 text-center text-emerald-800">Referente Magazzino</th>
                      <th className="p-3 text-center text-blue-800">Ufficio Acquisti</th>
                      <th className="p-3 text-center text-purple-800">DSGA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[11px]">
                    <tr>
                      <td className="p-3 font-medium text-slate-900">Registrazione carichi / scarichi giornalieri</td>
                      <td className="p-3 text-center text-emerald-600 font-bold">✓ Pieno</td>
                      <td className="p-3 text-center text-slate-400">Solo lettura</td>
                      <td className="p-3 text-center text-slate-400">Supervisione</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-medium text-slate-900">Segnalazione beni sottoscorta & richiesta reintegro</td>
                      <td className="p-3 text-center text-emerald-600 font-bold">✓ Genera</td>
                      <td className="p-3 text-center text-slate-400">Riceve</td>
                      <td className="p-3 text-center text-slate-400">Valuta</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-medium text-slate-900">Approvazione formale di spesa & visto contabile</td>
                      <td className="p-3 text-center text-slate-300">✗ No</td>
                      <td className="p-3 text-center text-slate-300">✗ No</td>
                      <td className="p-3 text-center text-purple-600 font-bold">✓ Esclusivo DSGA</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-medium text-slate-900">Emissione Ordine MePA con CIG & Fornitore</td>
                      <td className="p-3 text-center text-slate-300">✗ No</td>
                      <td className="p-3 text-center text-blue-600 font-bold">✓ Pieno</td>
                      <td className="p-3 text-center text-purple-600">Supervisione</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-medium text-slate-900">Monitoraggio Budget annuale e capitoli A.S.</td>
                      <td className="p-3 text-center text-slate-300">✗ No</td>
                      <td className="p-3 text-center text-blue-600">Spese Ordini</td>
                      <td className="p-3 text-center text-purple-600 font-bold">✓ Pieno Controllo</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition-colors"
          >
            Chiudi
          </button>
        </div>
      </div>
    </div>
  );
};
