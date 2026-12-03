/**
 * Verifica se l'utente autenticato è abilitato al caricamento massivo di ordini/richieste da PDF
 * nella Scheda Richiesta da Magazzino (abilitato per tutti gli utenti autorizzati).
 */
export function isPdfOrderImportEnabled(_email?: string | null, _name?: string | null): boolean {
  return true;
}
