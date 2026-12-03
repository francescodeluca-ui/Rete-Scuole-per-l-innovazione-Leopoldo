import { ReintegrationRequest, WorkflowState, UserRole } from '../types';

/**
 * Matrice Ufficiale degli 8 Stati del Workflow del Magazzino Scolastico
 */
export const WORKFLOW_STATES_META: Record<WorkflowState, {
  label: string;
  badgeBg: string;
  badgeColor: string;
  badgeBorder: string;
  description: string;
  activeRole: 'MAGAZZINIERE' | 'ASSISTENTE_AMM' | 'DSGA' | 'SISTEMA';
}> = {
  BOZZA: {
    label: 'Bozza',
    badgeBg: 'bg-slate-100',
    badgeColor: 'text-slate-700',
    badgeBorder: 'border-slate-300',
    description: 'La richiesta è in fase di compilazione da parte del Magazziniere.',
    activeRole: 'MAGAZZINIERE'
  },
  INVIATA_DA_MAGAZZINO: {
    label: 'Inviata da Magazzino',
    badgeBg: 'bg-blue-100',
    badgeColor: 'text-blue-900',
    badgeBorder: 'border-blue-300',
    description: 'Il Magazziniere ha inviato la richiesta: in attesa di quantificazione Costo + IVA da parte dell\'Assistente Amministrativo.',
    activeRole: 'ASSISTENTE_AMM'
  },
  VERIFICATA_ASS_AMM: {
    label: 'Verificata Ass. Amm.',
    badgeBg: 'bg-amber-100',
    badgeColor: 'text-amber-900',
    badgeBorder: 'border-amber-300',
    description: 'L\'Assistente Amministrativo ha controllato la richiesta, inserito Costo + IVA e inoltrato al DSGA.',
    activeRole: 'DSGA'
  },
  APPROVATA_DSGA: {
    label: 'Approvata DSGA',
    badgeBg: 'bg-emerald-100',
    badgeColor: 'text-emerald-900',
    badgeBorder: 'border-emerald-300',
    description: 'Il DSGA ha autorizzato la spesa e imputato il capitolo di bilancio.',
    activeRole: 'ASSISTENTE_AMM'
  },
  IN_ORDINE: {
    label: 'In Ordine Fornitore',
    badgeBg: 'bg-indigo-100',
    badgeColor: 'text-indigo-900',
    badgeBorder: 'border-indigo-300',
    description: 'L\'Assistente Amministrativo ha emesso il buono d\'ordine CIG al fornitore.',
    activeRole: 'ASSISTENTE_AMM'
  },
  CONSEGNATA_IN_MAGAZZINO: {
    label: 'Consegnata in Magazzino',
    badgeBg: 'bg-teal-100',
    badgeColor: 'text-teal-900',
    badgeBorder: 'border-teal-300',
    description: 'La merce è arrivata; il Magazziniere deve verificare la bolla/DDT con spunta e caricare i prodotti.',
    activeRole: 'MAGAZZINIERE'
  },
  CHIUSA: {
    label: 'Chiusa & Caricata',
    badgeBg: 'bg-slate-200',
    badgeColor: 'text-slate-800',
    badgeBorder: 'border-slate-300',
    description: 'Il Magazziniere ha riscontrato il DDT conforme e caricato i prodotti a magazzino.',
    activeRole: 'SISTEMA'
  },
  RESPINTA: {
    label: 'Respinta',
    badgeBg: 'bg-rose-100',
    badgeColor: 'text-rose-900',
    badgeBorder: 'border-rose-300',
    description: 'La richiesta è stata rifiutata (per mancanza di fondi o altra motivazione contabile).',
    activeRole: 'SISTEMA'
  }
};

/**
 * Normalizza lo stato della richiesta nel formato canonico WorkflowState
 */
export function resolveWorkflowState(req: ReintegrationRequest): WorkflowState {
  if (req.workflowState) return req.workflowState;

  switch (req.status) {
    case 'in_attesa_amministrativo':
      return 'INVIATA_DA_MAGAZZINO';
    case 'in_attesa_dsga':
      return 'VERIFICATA_ASS_AMM';
    case 'approvata':
      return 'APPROVATA_DSGA';
    case 'ordinata':
      return 'IN_ORDINE';
    case 'consegnata_in_magazzino':
      return 'CONSEGNATA_IN_MAGAZZINO';
    case 'ricevuta_caricata':
      return 'CHIUSA';
    case 'rifiutata':
      return 'RESPINTA';
    default:
      return 'INVIATA_DA_MAGAZZINO';
  }
}

/**
 * REGOLE DI VISIBILITÀ E ROW-LEVEL ACCESS
 * 
 * | Ruolo | Stato della Richiesta Visibile |
 * | MAGAZZINIERE | BOZZA, CONSEGNATA_IN_MAGAZZINO, CHIUSA (+ Storico proprie richieste) |
 * | ASSISTENTE_AMM | INVIATA_DA_MAGAZZINO, APPROVATA_DSGA (+ Storico generale) |
 * | DSGA | VERIFICATA_ASS_AMM (+ Storico autorizzazioni) |
 */
export function isRequestVisibleForRole(
  req: ReintegrationRequest,
  role: UserRole,
  userEmail?: string,
  viewMode: 'operativa' | 'storico' = 'operativa'
): boolean {
  const state = resolveWorkflowState(req);
  const cleanReqEmail = (req.requestedByEmail || '').trim().toLowerCase();
  const cleanUser = (userEmail || '').trim().toLowerCase();
  const isOwner = !!(cleanReqEmail && cleanUser && (
    cleanReqEmail === cleanUser || 
    (req.requestedBy || '').toLowerCase().includes(cleanUser.split('@')[0])
  ));

  // Editor / Controllo Completo ha visibilità totale su tutti gli stati del workflow
  if (role === 'editor') {
    return true;
  }

  // In modalità "storico", ogni ruolo vede il proprio perimetro di archivio
  if (viewMode === 'storico') {
    if (role === 'referente') {
      // Storico proprie richieste create dal magazziniere
      return !userEmail || isOwner;
    }
    if (role === 'dsga') {
      // Storico autorizzazioni (approvate, respinte, chiuse)
      return state === 'VERIFICATA_ASS_AMM' || state === 'APPROVATA_DSGA' || state === 'RESPINTA' || state === 'CHIUSA';
    }
    // Assistente Amministrativo e DS vedono lo storico generale dell'istituto
    return true;
  }

  // Modalità "operativa" (richieste in lavorazione attiva secondo la matrice di Row-Level Access)
  switch (role) {
    case 'referente': // MAGAZZINIERE: BOZZA, CONSEGNATA_IN_MAGAZZINO, CHIUSA (+ Storico proprie richieste)
      return (
        state === 'BOZZA' ||
        state === 'CONSEGNATA_IN_MAGAZZINO' ||
        state === 'CHIUSA' ||
        isOwner
      );

    case 'ufficio_acquisti': // ASSISTENTE_AMM: supervisione totale di tutte le richieste del magazziniere
      return true;

    case 'dsga': // DSGA: VERIFICATA_ASS_AMM (+ visto e capitolo)
      return state === 'VERIFICATA_ASS_AMM';

    case 'ds':   // DIRIGENTE SCOLASTICO: VERIFICATA_ASS_AMM e APPROVATA_DSGA
      return (
        state === 'VERIFICATA_ASS_AMM' ||
        state === 'APPROVATA_DSGA'
      );

    default:
      return true;
  }
}

/**
 * CODICE DI INTEGRAZIONE PER I FILTRI DI SICUREZZA DI GOOGLE WORKSPACE / APPSHEET / FIRESTORE / SQL
 */
export const SECURITY_RULES_CODE = {
  appSheetSecurityFilter: `
// =========================================================================
// APPSHEET SECURITY FILTER (Row-Level Security per Tabella Richieste)
// Incolla in: Data -> Tables -> Richieste -> Table properties -> Security Filter
// =========================================================================
OR(
  // 1. Ruolo MAGAZZINIERE: vede BOZZA, CONSEGNATA_IN_MAGAZZINO, CHIUSA o create da sé (USEREMAIL())
  AND(
    LOOKUP(USEREMAIL(), "Utenti", "Email", "Ruolo") = "MAGAZZINIERE",
    OR(
      [Stato] = "BOZZA",
      [Stato] = "CONSEGNATA_IN_MAGAZZINO",
      [Stato] = "CHIUSA",
      [Email_Richiedente] = USEREMAIL()
    )
  ),

  // 2. Ruolo ASSISTENTE_AMM: vede INVIATA_DA_MAGAZZINO, APPROVATA_DSGA, IN_ORDINE e storico
  AND(
    LOOKUP(USEREMAIL(), "Utenti", "Email", "Ruolo") = "ASSISTENTE_AMM",
    OR(
      [Stato] = "INVIATA_DA_MAGAZZINO",
      [Stato] = "APPROVATA_DSGA",
      [Stato] = "IN_ORDINE",
      [Stato] = "CONSEGNATA_IN_MAGAZZINO",
      [Stato] = "CHIUSA"
    )
  ),

  // 3. Ruolo DSGA / DS: vede VERIFICATA_ASS_AMM e lo storico delle autorizzazioni
  AND(
    OR(
      LOOKUP(USEREMAIL(), "Utenti", "Email", "Ruolo") = "DSGA",
      LOOKUP(USEREMAIL(), "Utenti", "Email", "Ruolo") = "DS"
    ),
    OR(
      [Stato] = "VERIFICATA_ASS_AMM",
      [Stato] = "APPROVATA_DSGA",
      [Stato] = "RESPINTA",
      [Stato] = "CHIUSA"
    )
  )
)
`.trim(),

  sqlRowLevelSecurity: `
-- =========================================================================
-- POSTGRESQL / CLOUD SQL ROW-LEVEL SECURITY (RLS) POLICIES
-- =========================================================================
ALTER TABLE richieste ENABLE ROW LEVEL SECURITY;

-- Funzione di supporto per ricavare il ruolo dalla tabella utenti
CREATE OR REPLACE FUNCTION get_current_user_role(p_email TEXT)
RETURNS TEXT AS $$
  SELECT ruolo FROM utenti WHERE email = p_email LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Policy di lettura row-level per ciascun ruolo
CREATE POLICY richieste_select_policy ON richieste
FOR SELECT USING (
  CASE get_current_user_role(current_setting('request.jwt.claim.email', true))
    WHEN 'MAGAZZINIERE' THEN
      stato IN ('BOZZA', 'CONSEGNATA_IN_MAGAZZINO', 'CHIUSA') OR email_richiedente = current_setting('request.jwt.claim.email', true)
    WHEN 'ASSISTENTE_AMM' THEN
      stato IN ('INVIATA_DA_MAGAZZINO', 'APPROVATA_DSGA', 'IN_ORDINE', 'CONSEGNATA_IN_MAGAZZINO', 'CHIUSA')
    WHEN 'DSGA' THEN
      stato IN ('VERIFICATA_ASS_AMM', 'APPROVATA_DSGA', 'RESPINTA', 'CHIUSA')
    WHEN 'DS' THEN
      true
    ELSE
      false
  END
);
`.trim(),

  firestoreRules: `
// =========================================================================
// FIRESTORE SECURITY RULES (firestore.rules)
// Basato su Google Workspace Authentication (request.auth.token.email)
// =========================================================================
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    function getUserRole() {
      return get(/databases/$(database)/documents/utenti/$(request.auth.token.email)).data.ruolo;
    }

    match /richieste/{richiestaId} {
      allow read: if request.auth != null && (
        (getUserRole() == 'MAGAZZINIERE' && (
          resource.data.stato in ['BOZZA', 'CONSEGNATA_IN_MAGAZZINO', 'CHIUSA'] ||
          resource.data.email_richiedente == request.auth.token.email
        )) ||
        (getUserRole() == 'ASSISTENTE_AMM' && (
          resource.data.stato in ['INVIATA_DA_MAGAZZINO', 'APPROVATA_DSGA', 'IN_ORDINE', 'CONSEGNATA_IN_MAGAZZINO', 'CHIUSA']
        )) ||
        (getUserRole() in ['DSGA', 'DS'] && (
          resource.data.stato in ['VERIFICATA_ASS_AMM', 'APPROVATA_DSGA', 'RESPINTA', 'CHIUSA']
        ))
      );

      allow create: if request.auth != null && 
        getUserRole() == 'MAGAZZINIERE' && 
        request.resource.data.stato in ['BOZZA', 'INVIATA_DA_MAGAZZINO'];

      allow update: if request.auth != null && (
        // Assistente Amm: valida richiesta o effettua ordine
        (getUserRole() == 'ASSISTENTE_AMM' && (
          (resource.data.stato == 'INVIATA_DA_MAGAZZINO' && request.resource.data.stato == 'VERIFICATA_ASS_AMM') ||
          (resource.data.stato == 'APPROVATA_DSGA' && request.resource.data.stato == 'IN_ORDINE') ||
          (resource.data.stato == 'IN_ORDINE' && request.resource.data.stato == 'CONSEGNATA_IN_MAGAZZINO')
        )) ||
        // DSGA: approva o respinge spesa
        (getUserRole() in ['DSGA', 'DS'] && (
          resource.data.stato == 'VERIFICATA_ASS_AMM' && request.resource.data.stato in ['APPROVATA_DSGA', 'RESPINTA']
        )) ||
        // Magazziniere: carica e chiude
        (getUserRole() == 'MAGAZZINIERE' && (
          resource.data.stato == 'CONSEGNATA_IN_MAGAZZINO' && request.resource.data.stato == 'CHIUSA'
        ))
      );
    }
  }
}
`.trim(),

  googleAppsScriptTrigger: `
/**
 * GOOGLE APPS SCRIPT WORKFLOW TRIGGER (Google Sheets & Google Workspace)
 * Invia notifiche email automatiche su cambio di stato al ruolo di competenza
 */
function onRichiestaStatoChange(e) {
  var sheet = e.source.getActiveSheet();
  if (sheet.getName() !== "Richieste") return;

  var row = e.range.getRow();
  var nuovoStato = sheet.getRange(row, 10).getValue(); // Colonna 10: Stato
  var codiceRichiesta = sheet.getRange(row, 1).getValue();
  var articolo = sheet.getRange(row, 3).getValue();
  var emailRichiedente = sheet.getRange(row, 8).getValue();

  switch(nuovoStato) {
    case "INVIATA_DA_MAGAZZINO":
      // Notifica all'Assistente Amministrativo (Di Donato / Ierace)
      GmailApp.sendEmail(
        "valerio.ierace@isisleopoldo2dilorena.edu.it",
        "Nuova Richiesta da Magazzino: " + codiceRichiesta,
        "La richiesta per " + articolo + " è stata inviata dal Magazzino. Accedi per valorizzare Costo + IVA."
      );
      break;

    case "VERIFICATA_ASS_AMM":
      // Notifica al DSGA (Francesco De Luca)
      GmailApp.sendEmail(
        "francesco.deluca@isisleopoldo2dilorena.edu.it",
        "Richiesta da Autorizzare: " + codiceRichiesta,
        "La richiesta per " + articolo + " è stata valorizzata. Apponi il visto e imputa il capitolo di spesa."
      );
      break;

    case "APPROVATA_DSGA":
      // Notifica all'Assistente Amministrativo per emissione buono d'ordine CIG
      GmailApp.sendEmail(
        "valerio.ierace@isisleopoldo2dilorena.edu.it",
        "Spesa Approvata dal DSGA: " + codiceRichiesta,
        "La spesa per " + articolo + " è stata approvata dal DSGA. Procedi con l'ordine CIG e invio al fornitore."
      );
      break;

    case "CONSEGNATA_IN_MAGAZZINO":
      // Notifica al Magazziniere per controllo bolla DDT
      GmailApp.sendEmail(
        emailRichiedente || "daniele.graziosi@isisleopoldo2dilorena.edu.it",
        "Merce in Consegna al Magazzino: " + codiceRichiesta,
        "L'ordine per " + articolo + " è arrivato. Effettua la spunta sulla bolla DDT e carica la giacenza."
      );
      break;

    case "CHIUSA":
      Logger.log("Richiesta " + codiceRichiesta + " completata e caricata a magazzino.");
      break;
  }
}
`.trim()
};
