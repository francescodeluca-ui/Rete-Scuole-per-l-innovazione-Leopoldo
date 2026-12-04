import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Shield,
  Package,
  ShoppingCart,
  CheckCircle2,
  FileSignature,
  RefreshCw,
  Search,
  HelpCircle,
  ArrowRight,
  Printer,
  Users
} from 'lucide-react';
import { UserRole } from '../types';

interface UserManualModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole?: UserRole;
}

interface ManualSection {
  id: string;
  title: string;
  roleBadge: string;
  badgeColor: string;
  icon: React.ReactNode;
  summary: string;
  steps: { title: string; detail: string }[];
  tips?: string[];
}

const MANUAL_SECTIONS: ManualSection[] = [
  {
    id: 'avvio',
    title: '1. Primo Avvio & Configurazione Istituto',
    roleBadge: 'Amministratore',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
    icon: <Shield className="w-4 h-4 text-rose-600" />,
    summary:
      'Al primo accesso assoluto l’Amministratore registra i dati anagrafici e fiscali della scuola e crea le proprie credenziali di governo.',
    steps: [
      {
        title: 'Registrazione Istituzione Scolastica',
        detail:
          'Inserire Denominazione Istituto, Codice Meccanografico, Codice Fiscale, Codice Univoco IPA, PEO, PEC e i nominativi di Dirigente Scolastico e DSGA (utilizzati automaticamente nelle intestazioni e firme dei documenti).'
      },
      {
        title: 'Creazione Account Amministratore',
        detail:
          'Impostare nome, email istituzionale (.edu.it / .istruzione.it) e password personale.'
      },
      {
        title: 'Abilitazione Operatori & Ruoli',
        detail:
          'Dalla barra superiore cliccare su "Configura Scuola & Gestisci Accessi" per creare gli account di Magazziniere, Ufficio Acquisti, DSGA e Dirigente Scolastico. Ogni nuovo account viene sincronizzato istantaneamente in cloud su tutti i PC.'
      }
    ],
    tips: [
      'Puoi copiare il Link Diretto per ciascun ruolo (?role=referente, ?role=ufficio_acquisti, ?role=dsga, ?role=ds) da salvare nei preferiti dei rispettivi computer.'
    ]
  },
  {
    id: 'magazziniere',
    title: '2. Gestione Magazzino, Carichi, Scarichi & Richieste',
    roleBadge: 'Magazziniere / Referente',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: <Package className="w-4 h-4 text-emerald-600" />,
    summary:
      'Il Magazziniere monitora le giacenze dei plessi/laboratori, registra gli scarichi interni, verifica le consegne DDT e invia le richieste di reintegro.',
    steps: [
      {
        title: 'Consultazione Giacenze e Sotto-Scorta',
        detail:
          'Nella scheda "Inventario" è possibile filtrare per magazzino, plesso o laboratorio e individuare subito gli articoli sotto la soglia minima.'
      },
      {
        title: 'Registrazione Scarico Materiale',
        detail:
          'Cliccare su "Scarico" accanto all’articolo (o usare lo Scarico Rapido), indicare quantità, plesso/laboratorio destinatario e causale. La giacenza si aggiorna in tempo reale.'
      },
      {
        title: 'Invio Richiesta di Reintegro (Singola o Multipla)',
        detail:
          'Quando occorre rifornire un articolo, cliccare su "Richiedi Reintegro" o su "Nuova Richiesta Multipla". Appena inviata, la richiesta appare istantaneamente sullo schermo dell’Ufficio Acquisti.'
      },
      {
        title: 'Controllo Consegna & Carico da DDT',
        detail:
          'Quando arriva la merce dal fornitore, aprire l’ordine in arrivo, verificare le quantità consegnate, inserire gli estremi del DDT e confermare: il carico in inventario avviene automaticamente.'
      }
    ],
    tips: [
      'Usa le funzioni di Stampa Inventario per generare i registri ufficiali suddivisi per singolo magazzino o plesso.'
    ]
  },
  {
    id: 'acquisti',
    title: '3. Valorizzazione Richieste & Buoni d’Ordine',
    roleBadge: 'Ufficio Acquisti',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: <ShoppingCart className="w-4 h-4 text-blue-600" />,
    summary:
      'L’Assistente Amministrativo riceve in tempo reale le richieste del magazzino, inserisce prezzi, IVA, fornitore e CIG, e predispone l’ordine per il visto.',
    steps: [
      {
        title: 'Ricezione e Valorizzazione Richieste',
        detail:
          'Nella sezione "Richieste di Reintegro" compaiono in tempo reale le domande dal magazzino. Inserire costo unitario netto, aliquota IVA, fornitore e capitolo di spesa.'
      },
      {
        title: 'Invio al DSGA per Visto di Copertura',
        detail:
          'Una volta valorizzata la richiesta, inoltrarla al DSGA per la verifica della disponibilità finanziaria nel Programma Annuale.'
      },
      {
        title: 'Emissione Buono d’Ordine & CIG',
        detail:
          'Dopo l’approvazione, generare il Buono d’Ordine completo di CIG, dati fornitore, dettaglio articoli e stampa su carta intestata della scuola.'
      }
    ],
    tips: [
      'L’anagrafica fornitori (P.IVA, PEC, indirizzo) viene salvata in cloud e riutilizzata automaticamente negli ordini successivi.'
    ]
  },
  {
    id: 'dsga_ds',
    title: '4. Visto Contabile, Autorizzazione & Determine',
    roleBadge: 'DSGA & Dirigente (RUP)',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    icon: <FileSignature className="w-4 h-4 text-indigo-600" />,
    summary:
      'DSGA e Dirigente Scolastico controllano la capienza dei capitoli di bilancio, appongono il visto di regolarità contabile e autorizzano gli ordini.',
    steps: [
      {
        title: 'Centro Approvazioni & Verifica Bilancio',
        detail:
          'Nella scheda "Approvazioni" vengono elencate le richieste valorizzate e gli ordini in attesa di autorizzazione con l’impatto sul capitolo del Programma Annuale.'
      },
      {
        title: 'Approvazione / Rilievo',
        detail:
          'Con un clic è possibile approvare la spesa (sbloccando immediatamente l’emissione o l’invio dell’ordine per l’Ufficio Acquisti) oppure inserire note di revisione.'
      },
      {
        title: 'Generazione Determina e Certificato Regolare Esecuzione',
        detail:
          'Dalla scheda ordini è possibile generare i documenti amministrativi precompilati con i dati dell’Istituto e del RUP.'
      }
    ]
  },
  {
    id: 'realtime',
    title: '5. Sincronizzazione Real-Time tra Computer & Stampe',
    roleBadge: 'Tutti i Ruoli',
    badgeColor: 'bg-slate-100 text-slate-800 border-slate-200',
    icon: <RefreshCw className="w-4 h-4 text-slate-700" />,
    summary:
      'Tutti i terminali della scuola (Magazzino, Segreteria Acquisti, DSGA, Dirigenza) lavorano sullo stesso database cloud in tempo reale.',
    steps: [
      {
        title: 'Aggiornamento Istantaneo senza Ricaricare',
        detail:
          'Ogni operazione (nuova richiesta, cambio stato ordine, carico DDT, scarico giacenza, modifica utenti) viene trasmessa via Firestore agli altri PC collegati entro 1-2 secondi.'
      },
      {
        title: 'Carta Intestata & Anno Scolastico',
        detail:
          'Dalle impostazioni in alto è possibile personalizzare l’Anno Scolastico corrente e la Carta Intestata dell’Istituto applicata a tutti i PDF generati.'
      }
    ]
  }
];

export const UserManualModal: React.FC<UserManualModalProps> = ({
  isOpen,
  onClose,
  currentRole
}) => {
  if (!isOpen) return null;

  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredSections = MANUAL_SECTIONS.filter((sec) => {
    if (selectedSectionId !== 'all' && sec.id !== selectedSectionId) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      sec.title.toLowerCase().includes(q) ||
      sec.summary.toLowerCase().includes(q) ||
      sec.roleBadge.toLowerCase().includes(q) ||
      sec.steps.some((s) => s.title.toLowerCase().includes(q) || s.detail.toLowerCase().includes(q))
    );
  });

  const handlePrintManual = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold tracking-tight">
                Manuale Operativo d&apos;Uso — Gestione Magazzino &amp; Acquisti Scolastici
              </h3>
              <p className="text-xs text-blue-200/80">
                Guida completa al flusso digitale integrato tra Magazziniere, Ufficio Acquisti, DSGA e Dirigente
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handlePrintManual}
              className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
              title="Stampa o salva in PDF il manuale"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Stampa Guida</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Barra Ricerca & Filtri Sezione */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <button
              type="button"
              onClick={() => setSelectedSectionId('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                selectedSectionId === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              Tutto il Manuale
            </button>
            {MANUAL_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedSectionId(sec.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                  selectedSectionId === sec.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {sec.roleBadge}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cerca nel manuale (es. DDT, CIG, scarico)..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Schema Flusso Operativo */}
        <div className="px-6 py-3 bg-indigo-50/70 border-b border-indigo-100 flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold text-indigo-950 shrink-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-indigo-200">
            <Users className="w-3 h-3 text-rose-600" /> 1. Admin abilita ruoli
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-emerald-200">
            <Package className="w-3 h-3 text-emerald-600" /> 2. Magazzino richiede reintegro
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-blue-200">
            <ShoppingCart className="w-3 h-3 text-blue-600" /> 3. Acquisti valorizza &amp; ordina
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-indigo-200">
            <FileSignature className="w-3 h-3 text-indigo-600" /> 4. DSGA/DS approva
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> 5. Carico DDT automatico
          </span>
        </div>

        {/* Contenuto Sezioni */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs text-slate-700">
          {filteredSections.length === 0 ? (
            <div className="text-center py-10 text-slate-500">
              Nessuna voce trovata per &ldquo;{searchQuery}&rdquo;. Prova con un altro termine.
            </div>
          ) : (
            filteredSections.map((section) => {
              const isHighlightedForCurrentRole =
                (currentRole === 'editor' && section.id === 'avvio') ||
                (currentRole === 'referente' && section.id === 'magazziniere') ||
                (currentRole === 'ufficio_acquisti' && section.id === 'acquisti') ||
                ((currentRole === 'dsga' || currentRole === 'ds') && section.id === 'dsga_ds');

              return (
                <div
                  key={section.id}
                  className={`rounded-2xl border p-5 transition-all ${
                    isHighlightedForCurrentRole
                      ? 'border-indigo-300 bg-indigo-50/30 shadow-xs'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center space-x-2">
                      <div className="p-1.5 rounded-lg bg-slate-100">{section.icon}</div>
                      <h4 className="text-sm font-extrabold text-slate-900">{section.title}</h4>
                    </div>
                    <div className="flex items-center gap-2">
                      {isHighlightedForCurrentRole && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white">
                          Il tuo ruolo attuale
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${section.badgeColor}`}
                      >
                        {section.roleBadge}
                      </span>
                    </div>
                  </div>

                  <p className="text-slate-600 mb-3.5 leading-relaxed">{section.summary}</p>

                  <div className="space-y-2.5">
                    {section.steps.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start space-x-2.5"
                      >
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div>
                          <div className="font-bold text-slate-900">{step.title}</div>
                          <div className="text-slate-600 mt-0.5 leading-relaxed">{step.detail}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {section.tips && section.tips.length > 0 && (
                    <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start space-x-2">
                      <HelpCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        {section.tips.map((tip, i) => (
                          <p key={i} className="font-medium">
                            <strong>Suggerimento:</strong> {tip}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>Manuale integrato • Sincronizzazione cloud Firestore attiva</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
          >
            Chiudi Manuale
          </button>
        </div>
      </div>
    </div>
  );
};
