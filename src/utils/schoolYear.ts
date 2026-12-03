/**
 * Gestione dinamica dell'Anno Scolastico per la Scuola Italiana
 * Un anno scolastico inizia il 1° Settembre dell'anno N e termina il 31 Agosto dell'anno N+1.
 * Ad ogni inizio anno (o mese di settembre) la data si aggiorna automaticamente a N/(N+1).
 * Formato standard: "2026/27" (oppure "2026/2027").
 */

export function getAutoSchoolYear(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0 = Gennaio, 8 = Settembre, 11 = Dicembre

  // Se siamo da Settembre a Dicembre, l'A.S. è anno_corrente / (anno_corrente + 1)
  // Es. Settembre 2026 -> 2026/27
  // Se siamo da Gennaio ad Agosto, l'A.S. è (anno_corrente - 1) / anno_corrente
  // Es. Febbraio 2027 -> 2026/27
  const startYear = month >= 8 ? year : year - 1;
  const endYearShort = (startYear + 1).toString().slice(-2);
  return `${startYear}/${endYearShort}`;
}

export function getAvailableSchoolYears(): string[] {
  const currentAuto = getAutoSchoolYear();
  const [startStr] = currentAuto.split('/');
  const baseYear = parseInt(startStr, 10) || 2026;

  const list: string[] = [];
  for (let i = -2; i <= 3; i++) {
    const y = baseYear + i;
    list.push(`${y}/${(y + 1).toString().slice(-2)}`);
  }
  return list;
}

export function formatSchoolYearDisplay(sy: string): string {
  if (!sy) return '2026/27';
  if (sy.includes('/')) {
    const [start, end] = sy.split('/');
    if (end.length === 4) {
      return `${start}/${end.slice(-2)}`;
    }
    return sy;
  }
  return sy;
}
