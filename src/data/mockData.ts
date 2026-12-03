import { 
  UserProfile, 
  UserRole,
  InventoryItem, 
  StockMovement, 
  ReintegrationRequest, 
  PurchaseOrder, 
  EmailLogEntry, 
  AppNotification, 
  SchoolBudget,
  ItemCategory,
  Supplier
} from '../types';

export const USER_PROFILES: Record<UserRole, UserProfile> = {
  referente: {
    id: 'user_graziosi',
    name: 'Daniele Graziosi',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'daniele.graziosi@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-emerald-600',
    description: 'Compito del Magazziniere (Daniele Graziosi): Invia richiesta ordine a Ufficio Acquisti, scarica beni, controllo bolla DDT e carico giacenza.',
    building: 'plesso Cittadella'
  },
  ufficio_acquisti: {
    id: 'ufficio_acquisti',
    name: 'Ufficio Acquisti',
    role: 'ufficio_acquisti',
    roleTitle: 'Ufficio Acquisti',
    roleBadge: 'Ufficio Acquisti • Ordini & CIG',
    email: 'ufficio.acquisti@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-blue-600',
    description: 'Compito Ufficio Acquisti: Riceve richieste del magazziniere, quantifica ordine (costo + IVA), inoltra a DSGA per visto, poi emette ordine CIG e spedisce al fornitore.'
  },
  dsga: {
    id: 'dsga',
    name: 'DSGA',
    role: 'dsga',
    roleTitle: 'DSGA',
    roleBadge: 'DSGA • Direzione Servizi Gen. e Amm.',
    email: 'dsga@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-indigo-700',
    description: 'Compito DSGA: Riceve la richiesta valorizzata da Ufficio Acquisti, appone il visto di regolarità contabile, imputa il capitolo di bilancio e autorizza la spesa.'
  },
  ds: {
    id: 'ds',
    name: 'Dirigente Scolastico',
    role: 'ds',
    roleTitle: 'Dirigente Scolastico (DS)',
    roleBadge: 'Dirigenza Scolastica • Legale Rappresentante',
    email: 'dirigente@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-purple-700',
    description: 'Compito Dirigente Scolastico: Direzione istituzionale, determine a contrarre, approvazione acquisti e supervisione Programma Annuale.'
  },
  editor: {
    id: 'editor',
    name: 'Davide Balbo',
    role: 'editor',
    roleTitle: 'Editor & Amministratore Globale',
    roleBadge: 'Editor • Controllo Completo',
    email: 'davide.balbo@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-rose-700',
    description: 'Editor con Controllo Completo: modifica dell\'applicazione, gestione completa di utenti, catalogo, workflow, ordini, visti e bilancio.',
    isEditor: true,
    hasFullControl: true
  }
};

export const INITIAL_USER_PROFILES: UserProfile[] = [
  // --- DSGA ---
  {
    id: 'user_deluca',
    name: 'Francesco De Luca',
    role: 'dsga',
    roleTitle: 'DSGA (Direttore Servizi Gen. e Amm.)',
    roleBadge: 'DSGA • Visto Contabile & Direzione',
    email: 'francesco.deluca@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-indigo-700',
    description: 'DSGA: riceve la richiesta valorizzata da Ufficio Acquisti, appone il visto contabile, imputa il capitolo di bilancio e autorizza la spesa.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2025-09-01'
  },
  // --- AMMINISTRATIVI (UFFICIO ACQUISTI) ---
  {
    id: 'user_ierace',
    name: 'Valerio Ierace',
    role: 'ufficio_acquisti',
    roleTitle: 'Assistente Amministrativo (Ufficio Acquisti)',
    roleBadge: 'Ufficio Acquisti • Ordini & CIG',
    email: 'valerio.ierace@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-blue-600',
    description: 'Ufficio Acquisti: riceve richieste del magazziniere, inserisce costo + IVA per visto DSGA, inserisce CIG e dati fornitore ed emette l\'ordine.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_didonato',
    name: 'Agata Di Donato',
    role: 'ufficio_acquisti',
    roleTitle: 'Assistente Amministrativo (Ufficio Acquisti)',
    roleBadge: 'Ufficio Acquisti • Ordini & CIG',
    email: 'agata.didonato@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-sky-600',
    description: 'Ufficio Acquisti: gestione preventivi fornitore, istruttoria contabile CIG e inoltro ordini.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_ufficio_acquisti_gen',
    name: 'Ufficio Acquisti (Generale)',
    role: 'ufficio_acquisti',
    roleTitle: 'Assistente Amministrativo (Ufficio Acquisti)',
    roleBadge: 'Ufficio Acquisti • Ordini & CIG',
    email: 'ufficio.acquisti@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-blue-700',
    description: 'Casella istituzionale Ufficio Acquisti: gestione richieste magazzino, determine, quantificazioni e ordini MePA.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2025-09-01'
  },
  // --- MAGAZZINIERI ---
  {
    id: 'user_graziosi',
    name: 'Daniele Graziosi',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'daniele.graziosi@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-emerald-600',
    description: 'Magazziniere: invio richieste fabbisogno, scarico beni, riscontro bolle DDT e carico giacenza.',
    building: 'plesso Cittadella',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_vagheggini',
    name: 'Luca Vagheggini',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'luca.vagheggini@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-teal-600',
    description: 'Magazziniere: invio richieste fabbisogno, scarico beni, riscontro bolle DDT e carico giacenza.',
    building: 'plesso Cittadella',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_andolina',
    name: 'Maria Andolina',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'maria.andolina@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-emerald-600',
    description: 'Magazziniere: invia richiesta a Ufficio Acquisti, integra prodotti, controllo magazzino, verifica DDT e carico giacenza.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_toni',
    name: 'Cristina Toni',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'cristina.toni@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-teal-600',
    description: 'Magazziniere: controllo scorte, verifica DDT e giacenza magazzino.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_campanella',
    name: 'Laura Campanella',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'laura.campanella@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-green-600',
    description: 'Magazziniere: controllo magazzino, ricezione merci e spunta DDT.',
    building: 'Sede Via Meda',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_ducci',
    name: 'Brunella Ducci',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'brunella.ducci@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-emerald-600',
    description: 'Magazziniere: controllo scorte, ricezione merci, gestione giacenze e spunta bolle DDT.',
    building: 'Sede Via Meda',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_clericuzio',
    name: 'Lucia Clericuzio',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'lucia.clericuzio@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-emerald-700',
    description: 'Magazziniere: monitoraggio scorte didattiche e carico merci.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_disomma',
    name: 'Antonietta Di Somma',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'antonietta.disomma@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-teal-700',
    description: 'Magazziniere: gestione forniture igiene/sanificazione e spunta DDT.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_ravasi',
    name: 'Fausto Ravasi',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'fausto.ravasi@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-emerald-700',
    description: 'Magazziniere: gestione scorte azienda agraria e spunta carichi con bolla DDT.',
    building: 'Magazzino Azienda agraria',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_ferrari',
    name: 'Maria Roberta Ferrari',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'mariarobertaferrari@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-emerald-600',
    description: 'Magazziniere: invio richieste fabbisogno, scarico beni, riscontro bolle DDT e carico giacenza.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_moriello',
    name: 'Marco Moriello',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'marco.moriello@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-teal-600',
    description: 'Magazziniere: invio richieste fabbisogno, scarico beni, riscontro bolle DDT e carico giacenza.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_donnarumma',
    name: 'Silvia Donnarumma',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'silvia.donnarumma@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-green-600',
    description: 'Magazziniere: invio richieste fabbisogno, scarico beni, riscontro bolle DDT e carico giacenza.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2025-09-01'
  },
  {
    id: 'user_lombardi',
    name: 'Barbara Lombardi',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'barbara.lombardi@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-emerald-600',
    description: 'Magazziniere: invio richieste fabbisogno, scarico beni, riscontro bolle DDT e carico giacenza.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2026-11-25'
  },
  {
    id: 'user_riccio',
    name: 'Antonio Salvatore Riccio',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'antoniosalvatore.riccio@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-teal-600',
    description: 'Magazziniere: invio richieste fabbisogno, scarico beni, riscontro bolle DDT e carico giacenza.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2026-11-25'
  },
  {
    id: 'user_moroni',
    name: 'Davide Moroni',
    role: 'referente',
    roleTitle: 'Magazziniere',
    roleBadge: 'Magazzino & Scorte',
    email: 'davide.moroni@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-emerald-600',
    description: 'Magazziniere: invio richieste fabbisogno, scarico beni, riscontro bolle DDT e carico giacenza.',
    building: 'Sede Centrale Cittadella',
    createdAt: '2026-12-03'
  },
  {
    id: 'user_balbo',
    name: 'Davide Balbo',
    role: 'referente',
    roleTitle: 'Magazziniere & Editor Globale',
    roleBadge: 'Magazziniere • Editor Globale',
    email: 'davide.balbo@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-rose-700',
    description: 'Magazziniere ed Editor con Controllo Completo: gestione scorte Magazzino Informatica, richieste ordini, DDT, catalogo e workflow.',
    building: 'Magazzino Informatica',
    isEditor: true,
    hasFullControl: true,
    createdAt: '2025-09-01'
  },
  // --- DIRIGENTE SCOLASTICO ---
  {
    id: 'user_simoni',
    name: 'Claudio Simoni',
    role: 'ds',
    roleTitle: 'Dirigente Scolastico (DS)',
    roleBadge: 'Dirigenza Scolastica • Legale Rappresentante',
    email: 'dirigente@isisleopoldo2dilorena.edu.it',
    avatarBg: 'bg-purple-700',
    description: 'Dirigente Scolastico (DS): legale rappresentante dell\'Istituto, determine a contrarre, approvazione acquisti.',
    building: 'Presidenza - Sede Centrale',
    createdAt: '2025-09-01'
  }
];

export const CATEGORY_LABELS: Record<ItemCategory, { label: string; color: string; border: string; bg: string }> = {
  cancelleria: {
    label: 'Cancelleria & Didattica',
    color: 'text-amber-800',
    border: 'border-amber-200',
    bg: 'bg-amber-50'
  },
  igiene_sanificazione: {
    label: 'Igiene & Sanificazione',
    color: 'text-teal-800',
    border: 'border-teal-200',
    bg: 'bg-teal-50'
  },
  informatica_digitale: {
    label: 'Informatica & Digitale',
    color: 'text-blue-800',
    border: 'border-blue-200',
    bg: 'bg-blue-50'
  },
  laboratorio_scienze: {
    label: 'Laboratori Scientifici',
    color: 'text-purple-800',
    border: 'border-purple-200',
    bg: 'bg-purple-50'
  },
  pronto_soccorso: {
    label: 'Pronto Soccorso (81/08)',
    color: 'text-rose-800',
    border: 'border-rose-200',
    bg: 'bg-rose-50'
  },
  arredi_manutenzione: {
    label: 'Arredi & Manutenzione',
    color: 'text-slate-800',
    border: 'border-slate-200',
    bg: 'bg-slate-100'
  }
};

export const INITIAL_ITEMS: InventoryItem[] = [];

export const INITIAL_MOVEMENTS: StockMovement[] = [];

export const INITIAL_REINTEGRATIONS: ReintegrationRequest[] = [];

export const INITIAL_ORDERS: PurchaseOrder[] = [];

export const INITIAL_EMAILS: EmailLogEntry[] = [];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [];

export const INITIAL_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-1',
    name: 'Lyreco Italia S.r.l.',
    piva: '13176500153',
    email: 'ordini.scuole@lyreco.it',
    phone: '02 950001',
    address: 'Via Cavour 1, Agrate Brianza (MB)',
    category: 'Cancelleria e Didattica',
    mepaCode: 'MEPA-LYR-2026',
    notes: 'Accordo quadro Consip cancelleria e carta fotocopiatrici',
    addedDate: '2026-09-01'
  },
  {
    id: 'sup-2',
    name: 'Borgione Centro Didattico S.r.l.',
    piva: '02027040019',
    email: 'commerciale@borgione.it',
    phone: '011 9691111',
    address: 'Via Moncalieri 68, San Mauro Torinese (TO)',
    category: 'Cancelleria e Materiale Didattico',
    mepaCode: 'MEPA-BOR-2026',
    notes: 'Fornitore accreditato per sussidi e materiale didattico laboratori',
    addedDate: '2026-09-01'
  },
  {
    id: 'sup-3',
    name: 'Gruppo Spaggiari Parma S.p.A.',
    piva: '00150470342',
    email: 'ordini@spaggiari.eu',
    phone: '0521 292111',
    address: 'Via Bernini 22/A, Parma (PR)',
    category: 'Cancelleria, Registri & Software',
    mepaCode: 'MEPA-SPA-2026',
    notes: 'Fornitore registri didattici, modulistica e stampati per la scuola',
    addedDate: '2026-09-01'
  },
  {
    id: 'sup-4',
    name: 'CampuStore S.r.l.',
    piva: '02409740244',
    email: 'scuole@campustore.it',
    phone: '0424 504650',
    address: 'Via Udine 13, Bassano del Grappa (VI)',
    category: 'Informatica, LIM & Reti',
    mepaCode: 'MEPA-CAM-2026',
    notes: 'Fornitore leader MePA per tecnologia scolastica, cavetteria e LIM',
    addedDate: '2026-09-01'
  },
  {
    id: 'sup-5',
    name: 'DeterClean Sanificazione S.r.l.',
    piva: '04512980482',
    email: 'ordini@deterclean.it',
    phone: '055 892011',
    address: 'Via Fiorentina 45, Campi Bisenzio (FI)',
    category: 'Igiene, Sanificazione & Carta',
    mepaCode: 'MEPA-DET-2026',
    notes: 'Forniture plessi Grosseto e succursali: carta mani e saponi',
    addedDate: '2026-09-01'
  },
  {
    id: 'sup-6',
    name: 'SicurScuola Sanitaria S.r.l.',
    piva: '03219840541',
    email: 'ordini@sicurscuola.it',
    phone: '075 514022',
    address: 'Via Settevalli 110, Perugia (PG)',
    category: 'Sicurezza e Primo Soccorso D.Lgs 81/08',
    mepaCode: 'MEPA-SIC-2026',
    notes: 'Presidi sanitari, cassette mediche D.Lgs 81/08 e ghiaccio',
    addedDate: '2026-09-01'
  },
  {
    id: 'sup-7',
    name: 'Carlo Erba Reagents S.r.l.',
    piva: '01802940968',
    email: 'servizio.clienti@cer.dgroup.it',
    phone: '02 939911',
    address: 'Via Meravigli 16, Milano (MI)',
    category: 'Laboratori Scientifici, Chimica & Agraria',
    mepaCode: 'MEPA-CER-2026',
    notes: 'Reagenti chimici, vetreria per laboratori chimici e agraria',
    addedDate: '2026-09-01'
  },
  {
    id: 'sup-8',
    name: 'Vastofer Ferramenta Tecnica S.r.l.',
    piva: '01294820691',
    email: 'commerciale@vastofer.it',
    phone: '0873 365201',
    address: 'C.da Piana S. Onofrio, Vasto (CH)',
    category: 'Arredi Scolastici & Manutenzione',
    mepaCode: 'MEPA-VAS-2026',
    notes: 'Ricambi banchi, minuteria, scale e attrezzature di manutenzione',
    addedDate: '2026-09-01'
  }
];

export const DEFAULT_SUPPLIERS: Supplier[] = INITIAL_SUPPLIERS;

export const SCHOOL_BUDGET_DATA: SchoolBudget = {
  schoolYear: '2026/27',
  totalAllocated: 52000.00,
  totalSpent: 0.00,
  totalCommitted: 0.00,
  chapters: [
    {
      code: 'A.1.1',
      name: 'Funzionamento generale e decoro della scuola',
      allocated: 0.00,
      spent: 0.00
    },
    {
      code: 'A.2.1',
      name: 'Funzionamento amministrativo',
      allocated: 0.00,
      spent: 0.00
    },
    {
      code: 'A.3.1',
      name: "Didattica e azioni per il miglioramento dell'offerta formativa",
      allocated: 0.00,
      spent: 0.00
    },
    {
      code: 'A.3.4',
      name: 'Progetto Pal (eventi e colazioni alberghiero)',
      allocated: 0.00,
      spent: 0.00
    },
    {
      code: 'G.1.1',
      name: 'Azienda agraria',
      allocated: 0.00,
      spent: 0.00
    },
    {
      code: 'A01/01',
      name: 'Funzionamento Didattico Generale & Cancelleria',
      allocated: 16000.00,
      spent: 0.00
    },
    {
      code: 'A01/02',
      name: 'Igiene, Sanificazione & Decoro Plessi',
      allocated: 14000.00,
      spent: 0.00
    },
    {
      code: 'A01/03',
      name: 'Sicurezza D.Lgs 81/08 & Presidi Sanitari',
      allocated: 5000.00,
      spent: 0.00
    },
    {
      code: 'P02/01',
      name: 'Informatica, LIM & Reti Multimediali',
      allocated: 11000.00,
      spent: 0.00
    },
    {
      code: 'P03/02',
      name: 'Laboratori Scientifici, Chimici & Agrari',
      allocated: 6000.00,
      spent: 0.00
    }
  ]
};

// Historical Monthly Expenses for School Year 2026/27 - Azzerate
export const HISTORICAL_MONTHLY_EXPENSES: Array<{
  monthKey: string;
  monthLabel: string;
  totalAmount: number;
  ordersCount: number;
  byCategory: Record<ItemCategory, number>;
  committedBudget: number;
}> = [];

export const SCHOOL_BUILDINGS = [
  'Magazzino Cittadella',
  'plesso Cittadella',
  'plesso via Meda',
  'Magazzino Chimica sede',
  'Magazzino Estetiste',
  'Magazzino Serra',
  'Magazzino Informatica',
  'Magazzino Cantina',
  'Magazzino Azienda agraria',
  'Magazzino Palestra Cittadella',
  'Magazzino Palestra Meda',
  'Magazzino Cucina Meda',
  'Magazzino detersivi Meda',
  'Palestra Cittadella',
  'Palestra Meda',
  'Laboratorio Serra',
  'Laboratorio Chimica',
  'Laboratorio Estetiste',
  'Laboratorio Cucina',
  'Laboratorio Sala',
  'Laboratorio Informatica',
  'Crisba'
];

