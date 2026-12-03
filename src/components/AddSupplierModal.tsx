import React, { useState, useEffect, useMemo } from 'react';
import { Supplier } from '../types';
import {
  X,
  Building,
  Mail,
  Phone,
  MapPin,
  Check,
  Plus,
  Edit3,
  Search,
  List
} from 'lucide-react';

interface AddSupplierModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (supplier: Supplier) => void;
  initialName?: string;
  suppliers?: Supplier[];
  initialEditingSupplier?: Supplier | null;
}

export const AddSupplierModal: React.FC<AddSupplierModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialName = '',
  suppliers = [],
  initialEditingSupplier = null
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingSupplierId, setEditingSupplierId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [name, setName] = useState(initialName);
  const [piva, setPiva] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [category, setCategory] = useState('Cancelleria e Didattica');
  const [mepaCode, setMepaCode] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const populateForm = (sup?: Supplier | null, defaultName = '') => {
    if (sup) {
      setEditingSupplierId(sup.id);
      setName(sup.name || '');
      setPiva(sup.piva || '');
      setEmail(sup.email || '');
      setPhone(sup.phone || '');
      setAddress(sup.address || '');
      setCategory(sup.category || 'Cancelleria e Didattica');
      setMepaCode(sup.mepaCode || '');
      setNotes(sup.notes || '');
    } else {
      setEditingSupplierId(null);
      setName(defaultName);
      setPiva('');
      setEmail('');
      setPhone('');
      setAddress('');
      setCategory('Cancelleria e Didattica');
      setMepaCode('');
      setNotes('');
    }
    setError('');
  };

  useEffect(() => {
    if (!isOpen) return;
    setSearchTerm('');
    if (initialEditingSupplier) {
      populateForm(initialEditingSupplier);
      setViewMode('form');
    } else if (initialName || suppliers.length === 0) {
      populateForm(null, initialName);
      setViewMode('form');
    } else {
      populateForm(null, '');
      setViewMode('list');
    }
  }, [isOpen, initialEditingSupplier, initialName, suppliers.length]);

  const filteredSuppliers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.piva || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.address || '').toLowerCase().includes(q) ||
        (s.mepaCode || '').toLowerCase().includes(q)
    );
  }, [suppliers, searchTerm]);

  if (!isOpen) return null;

  const handleOpenNew = () => {
    populateForm(null, '');
    setViewMode('form');
  };

  const handleOpenEdit = (sup: Supplier) => {
    populateForm(sup);
    setViewMode('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Inserisci la Ragione Sociale o Denominazione del fornitore.');
      return;
    }
    if (!piva.trim()) {
      setError("Inserisci la Partita IVA o il Codice Fiscale dell'azienda.");
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError("Inserisci un indirizzo email valido o PEC per l'invio degli ordini.");
      return;
    }

    const existing = editingSupplierId
      ? suppliers.find((s) => s.id === editingSupplierId)
      : undefined;

    const savedSupplier: Supplier = {
      id: editingSupplierId || `sup-${Date.now()}`,
      name: name.trim(),
      piva: piva.trim().toUpperCase(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      address: address.trim(),
      category: category.trim(),
      mepaCode: mepaCode.trim() || `MEPA-${piva.trim().slice(0, 8)}`,
      notes: notes.trim(),
      addedDate: existing?.addedDate || new Date().toISOString().split('T')[0]
    };

    onSave(savedSupplier);
    if (suppliers.length > 0 && !initialEditingSupplier) {
      setViewMode('list');
      setEditingSupplierId(null);
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {viewMode === 'list'
                  ? `Anagrafica Fornitori (${suppliers.length})`
                  : editingSupplierId
                  ? 'Modifica Anagrafica Fornitore'
                  : 'Nuova Anagrafica Fornitore MePA'}
              </h3>
              <p className="text-[11px] text-slate-500">
                Consulta, aggiungi o modifica i dati anagrafici dei fornitori accreditati
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        {suppliers.length > 0 && (
          <div className="px-4 pt-2 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`py-2 px-3 border-b-2 font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'border-blue-600 text-blue-700'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Elenco Fornitori ({suppliers.length})</span>
              </button>
              <button
                type="button"
                onClick={handleOpenNew}
                className={`py-2 px-3 border-b-2 font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer ${
                  viewMode === 'form' && !editingSupplierId
                    ? 'border-blue-600 text-blue-700'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuovo Fornitore</span>
              </button>
              {editingSupplierId && (
                <span className="py-2 px-3 border-b-2 border-amber-500 text-amber-800 font-bold flex items-center space-x-1">
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Modifica in corso</span>
                </span>
              )}
            </div>
          </div>
        )}

        {/* View Mode: Elenco Anagrafica Fornitori */}
        {viewMode === 'list' && (
          <div className="p-5 overflow-y-auto flex-1 space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cerca per ragione sociale, P.IVA, email, sede o codice MePA..."
                  className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
              <button
                type="button"
                onClick={handleOpenNew}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs flex items-center justify-center space-x-1.5 shrink-0 cursor-pointer shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuovo Fornitore</span>
              </button>
            </div>

            {filteredSuppliers.length === 0 ? (
              <div className="p-8 text-center text-slate-500 border border-dashed border-slate-200 rounded-xl">
                Nessun fornitore trovato in anagrafica con i criteri inseriti.
              </div>
            ) : (
              <div className="space-y-2">
                {filteredSuppliers.map((sup) => (
                  <div
                    key={sup.id}
                    className="p-3.5 rounded-xl border border-slate-200 hover:border-blue-300 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs">{sup.name}</span>
                        {sup.piva && (
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                            P.IVA: {sup.piva}
                          </span>
                        )}
                        {sup.mepaCode && (
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                            {sup.mepaCode}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        {sup.email && (
                          <span className="flex items-center space-x-1">
                            <Mail className="w-3 h-3 text-slate-400" />
                            <span>{sup.email}</span>
                          </span>
                        )}
                        {sup.phone && (
                          <span className="flex items-center space-x-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{sup.phone}</span>
                          </span>
                        )}
                        {sup.address && (
                          <span className="flex items-center space-x-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            <span>{sup.address}</span>
                          </span>
                        )}
                      </div>
                      {sup.category && (
                        <p className="text-[10px] text-slate-500">Settore: {sup.category}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      id={`btn-edit-supplier-${sup.id}`}
                      onClick={() => handleOpenEdit(sup)}
                      className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 shrink-0 transition-colors cursor-pointer"
                      title="Modifica i dati anagrafici di questo fornitore"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                      <span>Modifica</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* View Mode: Form Nuovo / Modifica Fornitore */}
        {viewMode === 'form' && (
          <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ragione Sociale / Denominazione Impresa *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                placeholder="es. Gruppo Spaggiari Parma S.p.A."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Partita IVA / Codice Fiscale *
                </label>
                <input
                  type="text"
                  required
                  value={piva}
                  onChange={(e) => {
                    setPiva(e.target.value);
                    setError('');
                  }}
                  placeholder="es. 00150470342"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email / PEC per Trasmissione Ordini *
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError('');
                    }}
                    placeholder="ordini.scuole@fornitore.it"
                    className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Settore Merceologico MePA
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-800 focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Cancelleria e Didattica">Cancelleria e Didattica</option>
                  <option value="Informatica, LIM & Reti">Informatica, LIM & Reti</option>
                  <option value="Igiene, Sanificazione & Carta">Igiene, Sanificazione & Carta</option>
                  <option value="Sicurezza e Primo Soccorso D.Lgs 81/08">Sicurezza e Primo Soccorso</option>
                  <option value="Laboratori Scientifici, Chimica & Agraria">Laboratori Scientifici & Agraria</option>
                  <option value="Arredi Scolastici & Manutenzione">Arredi Scolastici & Manutenzione</option>
                  <option value="Fornitore MePA / Accreditato">Fornitore MePA / Accreditato</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Codice / Bando MePA (Opzionale)
                </label>
                <input
                  type="text"
                  value={mepaCode}
                  onChange={(e) => setMepaCode(e.target.value)}
                  placeholder="es. BENI-CANC-2026"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono text-slate-800 focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Telefono / Ufficio Commerciale
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0564 123456"
                    className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Sede Legale / Città
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="es. Via Milano 10, Parma (PR)"
                    className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Note interne / Convenzione
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="es. Fornitore per accordo quadro didattica e registri, spedizione rapida con corriere espresso..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Footer Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2.5">
              {suppliers.length > 0 && !initialEditingSupplier ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSupplierId(null);
                    setViewMode('list');
                  }}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Torna all&apos;Elenco
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Annulla
                </button>
              )}
              <button
                type="submit"
                className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  {editingSupplierId ? 'Salva Modifiche Anagrafica' : 'Salva Fornitore in Anagrafica'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
