export type WarehouseId = 
  | 'cittadella' 
  | 'cucina_meda' 
  | 'detersivi_meda' 
  | 'chimica' 
  | 'estetiste' 
  | 'serra' 
  | 'informatica'
  | 'cantina'
  | 'azienda_agraria'
  | 'palestra_cittadella'
  | 'palestra_meda'
  | 'meda';

export type CanonicalWarehouseId = 
  | 'cittadella' 
  | 'cucina_meda' 
  | 'detersivi_meda' 
  | 'chimica' 
  | 'estetiste' 
  | 'serra' 
  | 'informatica'
  | 'cantina'
  | 'azienda_agraria'
  | 'palestra_cittadella'
  | 'palestra_meda';

export interface WarehouseDefinition {
  id: CanonicalWarehouseId;
  name: string;
  shortName: string;
  icon: string;
  badgeClass: string;
  cardBorder: string;
  bgLight: string;
  textColor: string;
  description: string;
  canonicalBuildings: string[];
}

export const WAREHOUSES: Record<WarehouseId, WarehouseDefinition> = {
  cittadella: {
    id: 'cittadella',
    name: 'Magazzino Cittadella',
    shortName: 'Cittadella',
    icon: '🏛️',
    badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-200',
    cardBorder: 'border-indigo-300',
    bgLight: 'bg-indigo-50/70',
    textColor: 'text-indigo-900',
    description: 'Magazzino Cittadella: Detersivi, Igiene e Cancelleria (Sede Centrale)',
    canonicalBuildings: [
      'Magazzino Cittadella',
      'plesso Cittadella'
    ]
  },
  chimica: {
    id: 'chimica',
    name: 'Magazzino Chimica sede',
    shortName: 'Chimica sede',
    icon: '🧪',
    badgeClass: 'bg-purple-100 text-purple-950 border-purple-300',
    cardBorder: 'border-purple-300',
    bgLight: 'bg-purple-50/70',
    textColor: 'text-purple-900',
    description: 'Laboratorio Chimica agraria, reagenti, vetreria scientifica e analisi didattiche',
    canonicalBuildings: [
      'Laboratorio Chimica',
      'Magazzino Chimica sede'
    ]
  },
  estetiste: {
    id: 'estetiste',
    name: 'Magazzino Estetiste',
    shortName: 'Estetiste',
    icon: '💅',
    badgeClass: 'bg-pink-100 text-pink-950 border-pink-300',
    cardBorder: 'border-pink-300',
    bgLight: 'bg-pink-50/70',
    textColor: 'text-pink-900',
    description: 'Laboratorio Estetiste, trattamenti viso/corpo, cosmesi didattica e presidi benessere',
    canonicalBuildings: [
      'Laboratorio Estetiste',
      'Magazzino Estetiste'
    ]
  },
  serra: {
    id: 'serra',
    name: 'Magazzino Serra',
    shortName: 'Serra',
    icon: '🌱',
    badgeClass: 'bg-emerald-100 text-emerald-950 border-emerald-300',
    cardBorder: 'border-emerald-300',
    bgLight: 'bg-emerald-50/70',
    textColor: 'text-emerald-900',
    description: 'Laboratorio Serra didattica, florovivaismo, substrati, terricci e sementi agrarie',
    canonicalBuildings: [
      'Laboratorio Serra',
      'Magazzino Serra'
    ]
  },
  informatica: {
    id: 'informatica',
    name: 'Magazzino Informatica',
    shortName: 'Informatica',
    icon: '💻',
    badgeClass: 'bg-cyan-100 text-cyan-950 border-cyan-300',
    cardBorder: 'border-cyan-300',
    bgLight: 'bg-cyan-50/70',
    textColor: 'text-cyan-900',
    description: 'Hardware, PC didattici, periferiche, toner, cavi di rete e beni tecnologici',
    canonicalBuildings: [
      'Magazzino Informatica',
      'Laboratorio Informatica'
    ]
  },
  cantina: {
    id: 'cantina',
    name: 'Magazzino Cantina',
    shortName: 'Cantina',
    icon: '🍷',
    badgeClass: 'bg-rose-100 text-rose-950 border-rose-300',
    cardBorder: 'border-rose-300',
    bgLight: 'bg-rose-50/70',
    textColor: 'text-rose-900',
    description: 'Magazzino Cantina: Enologia, vinificazione, bottiglie, tappi e mosti',
    canonicalBuildings: [
      'Magazzino Cantina'
    ]
  },
  azienda_agraria: {
    id: 'azienda_agraria',
    name: 'Magazzino Azienda agraria',
    shortName: 'Azienda agraria',
    icon: '🚜',
    badgeClass: 'bg-lime-100 text-lime-950 border-lime-300',
    cardBorder: 'border-lime-300',
    bgLight: 'bg-lime-50/70',
    textColor: 'text-lime-900',
    description: 'Azienda agraria, macchinari, sementi da campo, concimi e attrezzi rurali',
    canonicalBuildings: [
      'Magazzino Azienda agraria',
      'Crisba'
    ]
  },
  palestra_cittadella: {
    id: 'palestra_cittadella',
    name: 'Magazzino Palestra Cittadella',
    shortName: 'Palestra Cittadella',
    icon: '🏀',
    badgeClass: 'bg-orange-100 text-orange-950 border-orange-300',
    cardBorder: 'border-orange-300',
    bgLight: 'bg-orange-50/70',
    textColor: 'text-orange-900',
    description: 'Palestra sede centrale Cittadella, scienze motorie, palloni, tappetini, cronometri e attrezzi sportivi',
    canonicalBuildings: [
      'Magazzino Palestra Cittadella',
      'Palestra Cittadella'
    ]
  },
  palestra_meda: {
    id: 'palestra_meda',
    name: 'Magazzino Palestra Meda',
    shortName: 'Palestra Meda',
    icon: '⚽',
    badgeClass: 'bg-lime-100 text-lime-950 border-lime-300',
    cardBorder: 'border-lime-300',
    bgLight: 'bg-lime-50/70',
    textColor: 'text-lime-900',
    description: 'Palestra plesso via Meda, ginnastica, volley, calcetto, casacche e attrezzature per scienze motorie',
    canonicalBuildings: [
      'Magazzino Palestra Meda',
      'Palestra Meda'
    ]
  },
  cucina_meda: {
    id: 'cucina_meda',
    name: 'Magazzino Cucina Meda',
    shortName: 'Cucina Meda',
    icon: '🍳',
    badgeClass: 'bg-amber-100 text-amber-950 border-amber-300',
    cardBorder: 'border-amber-300',
    bgLight: 'bg-amber-50/70',
    textColor: 'text-amber-900',
    description: 'Plesso via Meda, Laboratorio Cucina, Dispensa e Laboratorio Sala/Bar',
    canonicalBuildings: [
      'plesso via Meda',
      'Laboratorio Cucina',
      'Laboratorio Sala',
      'Magazzino Cucina Meda'
    ]
  },
  detersivi_meda: {
    id: 'detersivi_meda',
    name: 'Magazzino detersivi Meda',
    shortName: 'Detersivi Meda',
    icon: '🧼',
    badgeClass: 'bg-teal-100 text-teal-950 border-teal-300',
    cardBorder: 'border-teal-300',
    bgLight: 'bg-teal-50/70',
    textColor: 'text-teal-900',
    description: 'Plesso via Meda, Deposito Detersivi, Prodotti Igiene e Sanificazione HACCP',
    canonicalBuildings: [
      'Deposito Pulizie Meda',
      'Magazzino detersivi Meda'
    ]
  },
  // Retrocompatibilità per codice/dati preesistenti con id 'meda'
  meda: {
    id: 'cucina_meda',
    name: 'Magazzino Cucina Meda',
    shortName: 'Cucina Meda',
    icon: '🍳',
    badgeClass: 'bg-amber-100 text-amber-950 border-amber-300',
    cardBorder: 'border-amber-300',
    bgLight: 'bg-amber-50/70',
    textColor: 'text-amber-900',
    description: 'Plesso via Meda, Laboratorio Cucina e Laboratorio Sale/Bar',
    canonicalBuildings: [
      'plesso via Meda',
      'Laboratorio Cucina',
      'Laboratorio Sala',
      'Magazzino Cucina Meda'
    ]
  }
};

export const ORDERED_WAREHOUSE_IDS: CanonicalWarehouseId[] = [
  'cittadella',
  'chimica',
  'estetiste',
  'serra',
  'informatica',
  'cantina',
  'azienda_agraria',
  'palestra_cittadella',
  'palestra_meda',
  'cucina_meda',
  'detersivi_meda'
];

/**
 * Classifica in modo automatico ed esaustivo qualsiasi dicitura, ubicazione, articolo o categoria negli 11 Magazzini d'Istituto:
 * 1. Magazzino Cittadella (Detersivi, Igiene e Cancelleria - Sede Centrale)
 * 2. Magazzino Chimica sede (Laboratorio Chimica, Reagenti, Vetreria)
 * 3. Magazzino Estetiste (Laboratorio Estetiste, Trattamenti Viso, Benessere)
 * 4. Magazzino Serra (Laboratorio Serra, Florovivaismo, Terricci)
 * 5. Magazzino Informatica (Hardware, PC, Toner, Reti)
 * 6. Magazzino Cantina (Enologia, vinificazione, bottiglie, tappi e mosti)
 * 7. Magazzino Azienda agraria (Mezzi, Concimi, Attrezzi rurali)
 * 8. Magazzino Palestra Cittadella (Attrezzi sportivi sede Cittadella)
 * 9. Magazzino Palestra Meda (Attrezzi sportivi plesso Meda)
 * 10. Magazzino Cucina Meda (Cucina, Sala/Bar, Alimenti enogastronomici)
 * 11. Magazzino detersivi Meda (Detersivi, igiene, sanificazione, pulizie via Meda)
 */
export function classifyWarehouse(
  locationOrBuilding?: string,
  itemName?: string,
  category?: string,
  explicitWarehouse?: string
): CanonicalWarehouseId {
  if (explicitWarehouse === 'cittadella') return 'cittadella';
  if (explicitWarehouse === 'chimica') return 'chimica';
  if (explicitWarehouse === 'estetiste') return 'estetiste';
  if (explicitWarehouse === 'serra') return 'serra';
  if (explicitWarehouse === 'informatica') return 'informatica';
  if (explicitWarehouse === 'cantina' || explicitWarehouse === 'cantina_didattica') return 'cantina';
  if (explicitWarehouse === 'azienda_agraria') return 'azienda_agraria';
  if (explicitWarehouse === 'palestra_cittadella') return 'palestra_cittadella';
  if (explicitWarehouse === 'palestra_meda') return 'palestra_meda';
  if (explicitWarehouse === 'cucina_meda') return 'cucina_meda';
  if (explicitWarehouse === 'detersivi_meda') return 'detersivi_meda';

  const combined = `${locationOrBuilding || ''} ${itemName || ''} ${category || ''}`.toLowerCase().trim();

  // Controllo Palestra Meda vs Palestra Cittadella
  if (
    combined.includes('palestra meda') ||
    combined.includes('palestra via meda') ||
    combined.includes('magazzino palestra meda') ||
    (combined.includes('palestra') && combined.includes('meda'))
  ) {
    return 'palestra_meda';
  }

  if (
    combined.includes('palestra cittadella') ||
    combined.includes('magazzino palestra cittadella') ||
    combined.includes('palestra centrale') ||
    combined.includes('palestra sede') ||
    combined.includes('scienze motorie') ||
    combined.includes('educazione fisica') ||
    combined.includes('palloni basket') ||
    combined.includes('palloni volley') ||
    combined.includes('palloni calcetto') ||
    combined.includes('tappetini fitness') ||
    combined.includes('cronometro sportivo')
  ) {
    if (combined.includes('meda')) return 'palestra_meda';
    return 'palestra_cittadella';
  }

  // 1. Controllo esplicito Magazzino Cittadella (Detersivi e Cancelleria)
  if (
    combined.includes('magazzino cittadella') ||
    combined.includes('detersivi cittadella')
  ) {
    return 'cittadella';
  }

  // 2. Controllo esplicito Informatica
  if (
    combined.includes('magazzino informatica') ||
    combined.includes('laboratorio informatica') ||
    combined.includes('informatica') ||
    combined.includes('computer') ||
    combined.includes('hardware') ||
    combined.includes('toner') ||
    combined.includes('stampante') ||
    combined.includes('router') ||
    combined.includes('switch') ||
    combined.includes('cavi lan') ||
    combined.includes('cavo ethernet') ||
    category === 'informatica_digitale'
  ) {
    return 'informatica';
  }

  // 3. Controllo esplicito Magazzino Cantina
  if (
    combined.includes('magazzino cantina') ||
    combined.includes('cantina') ||
    combined.includes('enolog') ||
    combined.includes('vinificaz') ||
    combined.includes('vino') ||
    (combined.includes('mosto') && !combined.includes('chimica')) ||
    combined.includes('imbottigli') ||
    combined.includes('barrique')
  ) {
    return 'cantina';
  }

  // 4. Controllo esplicito Azienda agraria e Crisba
  if (
    combined.includes('azienda agraria') ||
    combined.includes('crisba') ||
    combined.includes('trattor') ||
    combined.includes('concim') ||
    combined.includes('fitosanitar') ||
    combined.includes('motocoltivator') ||
    combined.includes('aratr') ||
    combined.includes('foraggio')
  ) {
    return 'azienda_agraria';
  }

  // 4. Controllo esplicito Chimica
  if (
    combined.includes('chimica sede') ||
    combined.includes('magazzino chimica') ||
    combined.includes('laboratorio chimica') ||
    combined.includes('reagenti') ||
    combined.includes('vetreria chimica') ||
    combined.includes('analisi mosti')
  ) {
    return 'chimica';
  }

  // 5. Controllo esplicito Estetiste
  if (
    combined.includes('magazzino estetiste') ||
    combined.includes('laboratorio estetiste') ||
    combined.includes('estetist') ||
    combined.includes('trattamenti viso') ||
    combined.includes('cosmesi') ||
    combined.includes('benessere')
  ) {
    return 'estetiste';
  }

  // 6. Controllo esplicito Serra
  if (
    combined.includes('magazzino serra') ||
    combined.includes('laboratorio serra') ||
    combined.includes('florovivaismo') ||
    combined.includes('terriccio') ||
    combined.includes('serra')
  ) {
    return 'serra';
  }

  // 7. Controllo esplicito Detersivi Meda
  if (
    combined.includes('detersivi meda') ||
    combined.includes('magazzino detersivi') ||
    combined.includes('deposito pulizie')
  ) {
    if (!combined.includes('cittadella')) {
      return 'detersivi_meda';
    }
  }

  // 8. Controllo esplicito Cucina Meda
  if (
    combined.includes('cucina meda') ||
    combined.includes('magazzino cucina')
  ) {
    return 'cucina_meda';
  }

  // Controllo pulizie/detersivi: Meda -> detersivi_meda, Cittadella/Generale -> cittadella (Detersivi e Cancelleria)
  const isCleaning = (
    combined.includes('detersiv') ||
    combined.includes('pulizi') ||
    combined.includes('pulizie') ||
    combined.includes('sanific') ||
    combined.includes('disinfett') ||
    combined.includes('sgrassatore') ||
    combined.includes('candeggina') ||
    combined.includes('sapone') ||
    combined.includes('mocio') ||
    combined.includes('spugn') ||
    combined.includes('carta igienica') ||
    combined.includes('asciugamani') ||
    category === 'igiene_sanificazione'
  );

  const isMeda = combined.includes('meda') || combined.includes('cucina') || combined.includes('sala') || combined.includes('sale') || explicitWarehouse === 'meda';

  if (isMeda && isCleaning && !combined.includes('cittadella')) {
    return 'detersivi_meda';
  }

  if (isCleaning && !isMeda) {
    return 'cittadella';
  }

  // Cucina Meda: cucina, sale, sala, enogastronomia, alimenti o sede Meda
  if (
    combined.includes('cucina') ||
    combined.includes('sala') ||
    combined.includes('sale') ||
    combined.includes('bar') ||
    combined.includes('aliment') ||
    combined.includes('enogastronom') ||
    combined.includes('tovagli') ||
    combined.includes('bicchier') ||
    combined.includes('calic') ||
    combined.includes('pentol') ||
    combined.includes('posat') ||
    combined.includes('meda')
  ) {
    return 'cucina_meda';
  }

  // Default a Magazzino Cittadella (Detersivi e Cancelleria - Sede Centrale)
  return 'cittadella';
}

export function getWarehouseName(
  locationOrBuilding?: string,
  itemName?: string,
  category?: string,
  explicitWarehouse?: string
): string {
  const id = classifyWarehouse(locationOrBuilding, itemName, category, explicitWarehouse);
  return WAREHOUSES[id].name;
}

export function getWarehouseIcon(
  locationOrBuilding?: string,
  itemName?: string,
  category?: string,
  explicitWarehouse?: string
): string {
  const id = classifyWarehouse(locationOrBuilding, itemName, category, explicitWarehouse);
  return WAREHOUSES[id].icon;
}

export function getWarehouseBadgeInfo(
  locationOrBuilding?: string,
  itemName?: string,
  category?: string,
  explicitWarehouse?: string
): {
  id: CanonicalWarehouseId;
  name: string;
  shortName: string;
  icon: string;
  badgeClass: string;
} {
  const id = classifyWarehouse(locationOrBuilding, itemName, category, explicitWarehouse);
  const def = WAREHOUSES[id];
  return {
    id: def.id,
    name: def.name,
    shortName: def.shortName,
    icon: def.icon,
    badgeClass: def.badgeClass
  };
}
