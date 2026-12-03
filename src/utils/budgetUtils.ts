import { PurchaseOrder, ReintegrationRequest, SchoolBudget } from '../types';

export const REQUIRED_PA_CHAPTERS: ReadonlyArray<{ code: string; name: string }> = [
  {
    code: 'A.1.1',
    name: 'Funzionamento generale e decoro della scuola'
  },
  {
    code: 'A.2.1',
    name: 'Funzionamento amministrativo'
  },
  {
    code: 'A.3.1',
    name: "Didattica e azioni per il miglioramento dell'offerta formativa"
  },
  {
    code: 'A.3.4',
    name: 'Progetto Pal (eventi e colazioni alberghiero)'
  },
  {
    code: 'G.1.1',
    name: 'Azienda agraria'
  }
];

export function normalizeChapterCode(raw: string): string {
  return (raw || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Individua l'indice del capitolo/scheda illustrativa del Programma Annuale
 * corrispondente alla stringa salvata su richiesta o ordine.
 */
export function findMatchingChapterIndex(
  chapters: SchoolBudget['chapters'],
  chapterLabel?: string
): number {
  if (!chapterLabel || !chapters || chapters.length === 0) return -1;
  const trimmed = chapterLabel.trim();
  if (!trimmed) return -1;

  const lower = trimmed.toLowerCase();
  const codeCandidateRaw = trimmed.split(' - ')[0].trim();
  const normCandidateCode = normalizeChapterCode(codeCandidateRaw);
  const normFull = normalizeChapterCode(trimmed);

  // 1. Match esatto sul codice normalizzato (es. "A.2.1" / "A 2.1" / "A01/01")
  let idx = chapters.findIndex(
    (ch) => normalizeChapterCode(ch.code) === normCandidateCode && normCandidateCode.length > 0
  );
  if (idx >= 0) return idx;

  // 2. Match per prefisso codice nel testo completo (es. "A.1.1 Funzionamento generale...")
  idx = chapters.findIndex((ch) => {
    const normChCode = normalizeChapterCode(ch.code);
    return normChCode.length > 0 && (normFull.startsWith(normChCode) || lower.includes(ch.code.toLowerCase()));
  });
  if (idx >= 0) return idx;

  // 3. Match per nome capitolo
  idx = chapters.findIndex(
    (ch) =>
      lower.includes(ch.name.toLowerCase()) ||
      ch.name.toLowerCase().includes(lower)
  );
  return idx;
}

/**
 * Garantisce la presenza delle schede illustrative ufficiali del Programma Annuale
 * senza mai azzerare o sovrascrivere stanziamenti e spese già registrate dal DSGA.
 */
export function ensureRequiredProgrammaAnnualeChapters(budget: SchoolBudget): SchoolBudget {
  const existingChapters = Array.isArray(budget?.chapters)
    ? budget.chapters.map((ch) => ({
        code: (ch.code || '').trim(),
        name: (ch.name || '').trim(),
        allocated: Number.isFinite(Number(ch.allocated)) ? Number(ch.allocated) : 0,
        spent: Number.isFinite(Number(ch.spent)) ? Number(ch.spent) : 0
      }))
    : [];

  const updatedChapters = [...existingChapters];

  REQUIRED_PA_CHAPTERS.forEach((reqCh) => {
    const reqNorm = normalizeChapterCode(reqCh.code);
    const alreadyExists = updatedChapters.some(
      (ch) =>
        normalizeChapterCode(ch.code) === reqNorm ||
        ch.name.trim().toLowerCase() === reqCh.name.trim().toLowerCase()
    );
    if (!alreadyExists) {
      updatedChapters.push({
        code: reqCh.code,
        name: reqCh.name,
        allocated: 0,
        spent: 0
      });
    }
  });

  return {
    schoolYear: budget?.schoolYear || '2026/27',
    totalAllocated: Number.isFinite(Number(budget?.totalAllocated)) ? Number(budget.totalAllocated) : 0,
    totalSpent: Number.isFinite(Number(budget?.totalSpent)) ? Number(budget.totalSpent) : 0,
    totalCommitted: Number.isFinite(Number(budget?.totalCommitted)) ? Number(budget.totalCommitted) : 0,
    chapters: updatedChapters
  };
}

/**
 * Scarica il budget generale e la corrispondente scheda illustrativa del Programma Annuale
 * quando un ordine va a buon fine (consegnato_caricato).
 * Riconcilia automaticamente eventuali pre-impegni scalati al visto DSGA per evitare doppi conteggi.
 */
export function applyOrderCompletionToBudget(params: {
  prevBudget: SchoolBudget;
  order: PurchaseOrder;
  linkedRequests?: ReintegrationRequest[];
}): {
  nextBudget: SchoolBudget;
  didDeduct: boolean;
  deductedAmount: number;
  chapterLabel: string;
} {
  const { prevBudget, order, linkedRequests = [] } = params;
  const normalizedBudget = ensureRequiredProgrammaAnnualeChapters(prevBudget);
  const orderAmount = Math.max(0, Number(order.totalAmount) || 0);
  const targetChapterLabel = (order.financialChapter || '').trim();

  if (
    order.budgetDeducted &&
    Math.abs((order.budgetDeductedAmount || 0) - orderAmount) < 0.005 &&
    (order.budgetDeductedChapter || '').trim() === targetChapterLabel
  ) {
    return {
      nextBudget: normalizedBudget,
      didDeduct: false,
      deductedAmount: orderAmount,
      chapterLabel: targetChapterLabel
    };
  }

  let updatedChapters = normalizedBudget.chapters.map((ch) => ({ ...ch }));
  let updatedTotalSpent = normalizedBudget.totalSpent;
  let updatedTotalCommitted = normalizedBudget.totalCommitted;

  // 1. Se questo ordine era già stato scaricato in precedenza, storna il vecchio importo prima di applicare il nuovo
  if (order.budgetDeducted && (order.budgetDeductedAmount || 0) > 0) {
    const prevDedAmt = Number(order.budgetDeductedAmount) || 0;
    const prevIdx = findMatchingChapterIndex(updatedChapters, order.budgetDeductedChapter);
    if (prevIdx >= 0) {
      updatedChapters[prevIdx] = {
        ...updatedChapters[prevIdx],
        spent: Math.max(0, Number((updatedChapters[prevIdx].spent - prevDedAmt).toFixed(2)))
      };
    }
    updatedTotalSpent = Math.max(0, Number((updatedTotalSpent - prevDedAmt).toFixed(2)));
  } else {
    // 2. Riconcilia eventuali importi già pre-scalati sulle richieste collegate in fase di visto DSGA
    linkedRequests.forEach((req) => {
      const preScaled =
        typeof req.preScaledBudgetAmount === 'number'
          ? Math.max(0, req.preScaledBudgetAmount)
          : (req.dsgaApprovedBy || req.dsgaDecisionDate) && (req.estimatedTotal || 0) > 0
          ? Number(req.estimatedTotal) || 0
          : 0;

      if (preScaled > 0 && updatedTotalSpent >= preScaled) {
        const preChapter = req.preScaledBudgetChapter || req.dsgaCapitoloSpesa;
        const chIdx = findMatchingChapterIndex(updatedChapters, preChapter);
        if (chIdx >= 0 && updatedChapters[chIdx].spent >= preScaled) {
          updatedChapters[chIdx] = {
            ...updatedChapters[chIdx],
            spent: Math.max(0, Number((updatedChapters[chIdx].spent - preScaled).toFixed(2)))
          };
        }
        updatedTotalSpent = Math.max(0, Number((updatedTotalSpent - preScaled).toFixed(2)));
      }
    });

    // Rilascia l'importo impegnato dell'ordine ora passato a consuntivo
    if (orderAmount > 0) {
      updatedTotalCommitted = Math.max(0, Number((updatedTotalCommitted - orderAmount).toFixed(2)));
    }
  }

  // 3. Scarica l'importo effettivo dell'ordine andato a buon fine sul budget generale e sulla singola scheda P.A.
  if (orderAmount > 0) {
    updatedTotalSpent = Number((updatedTotalSpent + orderAmount).toFixed(2));
    const targetIdx = findMatchingChapterIndex(updatedChapters, targetChapterLabel);
    if (targetIdx >= 0) {
      updatedChapters[targetIdx] = {
        ...updatedChapters[targetIdx],
        spent: Number((updatedChapters[targetIdx].spent + orderAmount).toFixed(2))
      };
    }
  }

  return {
    nextBudget: {
      ...normalizedBudget,
      totalSpent: updatedTotalSpent,
      totalCommitted: updatedTotalCommitted,
      chapters: updatedChapters
    },
    didDeduct: true,
    deductedAmount: orderAmount,
    chapterLabel: targetChapterLabel
  };
}

/**
 * Se un ordine precedentemente concluso viene riportato in bozza/stato precedente,
 * ripristina la cifra scaricata sul budget generale e sul capitolo corrispondente.
 */
export function revertOrderCompletionFromBudget(
  prevBudget: SchoolBudget,
  order: PurchaseOrder
): SchoolBudget {
  const normalizedBudget = ensureRequiredProgrammaAnnualeChapters(prevBudget);
  if (!order.budgetDeducted || !(order.budgetDeductedAmount && order.budgetDeductedAmount > 0)) {
    return normalizedBudget;
  }

  const dedAmt = Number(order.budgetDeductedAmount) || 0;
  const updatedChapters = normalizedBudget.chapters.map((ch) => ({ ...ch }));
  const chIdx = findMatchingChapterIndex(updatedChapters, order.budgetDeductedChapter || order.financialChapter);
  if (chIdx >= 0) {
    updatedChapters[chIdx] = {
      ...updatedChapters[chIdx],
      spent: Math.max(0, Number((updatedChapters[chIdx].spent - dedAmt).toFixed(2)))
    };
  }

  return {
    ...normalizedBudget,
    totalSpent: Math.max(0, Number((normalizedBudget.totalSpent - dedAmt).toFixed(2))),
    chapters: updatedChapters
  };
}
