import { OrderItem } from '../types';

export const STANDARD_IVA_RATES = [4, 5, 10, 22] as const;

export interface IvaRateEntry {
  rate: number;
  taxable: number;
  ivaAmount: number;
}

export interface OrderIvaBreakdown {
  subtotal: number;
  standardRates: IvaRateEntry[];
  otherRates: IvaRateEntry[];
  allRates: IvaRateEntry[];
  zeroTaxable: number;
  totalIva: number;
  totalAmount: number;
  effectiveIvaRate: number;
}

export interface IvaCalculableLine {
  quantity?: number;
  unitPrice?: number;
  total?: number;
  ivaRate?: number;
  ivaAmount?: number;
}

/**
 * Calcola il riepilogo economico di un ordine separando gli importi imponibili e IVA
 * per ciascuna aliquota standard (4%, 5%, 10%, 22%) oltre ad eventuali altre aliquote,
 * restituendo poi il Totale IVA complessivo e il Totale Ordine IVA inclusa.
 */
export function calculateOrderIvaBreakdown(
  items: ReadonlyArray<IvaCalculableLine | OrderItem> = [],
  fallbackRate: number = 22,
  legacySubtotal?: number,
  legacyTotalAmount?: number
): OrderIvaBreakdown {
  const rawByRate = new Map<number, { taxable: number; iva: number }>();

  STANDARD_IVA_RATES.forEach((rate) => {
    rawByRate.set(rate, { taxable: 0, iva: 0 });
  });

  let zeroTaxableRaw = 0;
  let computedSubtotalRaw = 0;

  if (items.length > 0) {
    items.forEach((item) => {
      const hasExplicitTotal = typeof item.total === 'number' && Number.isFinite(item.total);
      const qty = Math.max(0, Number(item.quantity) || 0);
      const unitPrice = Math.max(0, Number(item.unitPrice) || 0);
      const rowSub = hasExplicitTotal ? Math.max(0, Number(item.total)) : qty * unitPrice;

      const rawRate =
        item.ivaRate !== undefined && item.ivaRate !== null && Number.isFinite(Number(item.ivaRate))
          ? Math.max(0, Number(item.ivaRate))
          : Math.max(0, Number(fallbackRate) || 0);

      // Normalizza chiavi standard (es. 4, 5, 10, 22) mantenendo eventuali decimali personalizzati
      const rateKey = Math.round(rawRate * 100) / 100;
      const rowIva = rowSub * (rateKey / 100);

      computedSubtotalRaw += rowSub;

      if (rateKey === 0) {
        zeroTaxableRaw += rowSub;
        return;
      }

      const prev = rawByRate.get(rateKey) || { taxable: 0, iva: 0 };
      rawByRate.set(rateKey, {
        taxable: prev.taxable + rowSub,
        iva: prev.iva + rowIva
      });
    });
  } else if (typeof legacySubtotal === 'number' && Number.isFinite(legacySubtotal)) {
    const cleanLegacySub = Math.max(0, legacySubtotal);
    const cleanLegacyIva =
      typeof legacyTotalAmount === 'number' && Number.isFinite(legacyTotalAmount)
        ? Math.max(0, Number((legacyTotalAmount - cleanLegacySub).toFixed(2)))
        : Number((cleanLegacySub * (fallbackRate / 100)).toFixed(2));
    const rateKey = Math.round(Math.max(0, fallbackRate) * 100) / 100;
    computedSubtotalRaw = cleanLegacySub;
    if (rateKey === 0) {
      zeroTaxableRaw = cleanLegacySub;
    } else {
      rawByRate.set(rateKey, { taxable: cleanLegacySub, iva: cleanLegacyIva });
    }
  }

  const standardRates: IvaRateEntry[] = STANDARD_IVA_RATES.map((rate) => {
    const bucket = rawByRate.get(rate) || { taxable: 0, iva: 0 };
    return {
      rate,
      taxable: Number(bucket.taxable.toFixed(2)),
      ivaAmount: Number(bucket.iva.toFixed(2))
    };
  });

  const standardSet = new Set<number>(STANDARD_IVA_RATES);
  const otherRates: IvaRateEntry[] = Array.from(rawByRate.entries())
    .filter(([rate, bucket]) => !standardSet.has(rate) && (bucket.taxable > 0 || bucket.iva > 0))
    .sort((a, b) => a[0] - b[0])
    .map(([rate, bucket]) => ({
      rate,
      taxable: Number(bucket.taxable.toFixed(2)),
      ivaAmount: Number(bucket.iva.toFixed(2))
    }));

  const allRates = [...standardRates, ...otherRates];
  const subtotal = Number(computedSubtotalRaw.toFixed(2));
  const totalIva = Number(
    allRates.reduce((acc, entry) => acc + entry.ivaAmount, 0).toFixed(2)
  );
  const totalAmount = Number((subtotal + totalIva).toFixed(2));
  const effectiveIvaRate = subtotal > 0 ? Math.round((totalIva / subtotal) * 100) : Math.round(fallbackRate);

  return {
    subtotal,
    standardRates,
    otherRates,
    allRates,
    zeroTaxable: Number(zeroTaxableRaw.toFixed(2)),
    totalIva,
    totalAmount,
    effectiveIvaRate
  };
}
