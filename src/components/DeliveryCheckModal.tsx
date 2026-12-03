import React, { useState, useEffect } from 'react';
import {
  PurchaseOrder,
  ItemCategory,
  InventoryItem,
  SCHOOL_BUILDINGS,
  UserRole,
  WarehouseType,
  SchoolLetterheadConfig
} from '../types';
import { classifyWarehouse, getWarehouseBadgeInfo } from '../utils/warehouseClassifier';
import { generateRegularExecutionCertificatePdf } from '../utils/regularExecutionCertificatePdf';
import {
  PackageCheck,
  CheckSquare,
  Square,
  Truck,
  Calendar,
  Hash,
  FileCheck,
  Building,
  X,
  ArrowRight,
  Boxes,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  Award,
  Printer,
  CheckCircle2
} from 'lucide-react';

export interface DeliveryCheckResult {
  cigCode: string;
  ddtNumber: string;
  ddtDate: string;
  carrier: string;
  packagesCount: number;
  packagingCondition: 'integri' | 'con_riserva' | 'danneggiati';
  checkedNotes: string;
  correspondenceConfirmed: boolean;
  generateCertificatePdf: boolean;
  itemsChecked: {
    itemId?: string;
    itemCode: string;
    name: string;
    orderedQuantity: number;
    quantity: number;
    unit: string;
    unitPrice: number;
    checked: boolean;
    category?: ItemCategory;
    targetBuilding?: string;
    targetCabinet?: string;
    warehouse?: WarehouseType;
    requestId?: string;
    requestCode?: string;
  }[];
}

interface DeliveryCheckModalProps {
  isOpen: boolean;
  order: PurchaseOrder | null;
  inventoryItems?: InventoryItem[];
  currentRole?: UserRole;
  letterheadConfig?: SchoolLetterheadConfig | null;
  schoolYear?: string;
  onClose: () => void;
  onConfirmDeliveryCheck: (orderId: string, result: DeliveryCheckResult) => void;
  operatorName: string;
}

const isValidOrderCig = (raw?: string): boolean => {
  const normalized = (raw || '').trim().toUpperCase();
  return (
    normalized.length >= 5 &&
    !normalized.includes('DA-DEFINIR') &&
    !normalized.includes('DA DEFINIR') &&
    !normalized.includes('NON INDICAT')
  );
};

export const DeliveryCheckModal: React.FC<DeliveryCheckModalProps> = ({
  isOpen,
  order,
  currentRole,
  letterheadConfig,
  schoolYear = '2026/27',
  onClose,
  onConfirmDeliveryCheck,
  operatorName
}) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const [cigCodeInput, setCigCodeInput] = useState<string>('');
  const [ddtNumber, setDdtNumber] = useState<string>(
    order?.ddtNumber || `DDT-${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [ddtDate, setDdtDate] = useState<string>(order?.ddtDate || todayStr);
  const [carrier, setCarrier] = useState<string>(order?.carrier || 'Corriere Espresso Nazionale (BRT / GLS / TNT)');
  const [packagesCount, setPackagesCount] = useState<number>(order?.packagesCount || 1);
  const [packagingCondition, setPackagingCondition] = useState<'integri' | 'con_riserva' | 'danneggiati'>(
    order?.packagingCondition || 'integri'
  );
  const [checkedNotes, setCheckedNotes] = useState<string>(
    order?.checkedNotes ||
      'Accertata corrispondenza quantitativa e qualitativa tra Ordine, Bolla DDT e beni effettivamente arrivati in magazzino.'
  );
  const [correspondenceConfirmed, setCorrespondenceConfirmed] = useState<boolean>(true);
  const [generateCertificatePdf, setGenerateCertificatePdf] = useState<boolean>(true);

  const [itemsChecklist, setItemsChecklist] = useState<
    {
      itemId?: string;
      itemCode: string;
      name: string;
      orderedQuantity: number;
      quantity: number;
      unit: string;
      unitPrice: number;
      checked: boolean;
      category?: ItemCategory;
      targetBuilding?: string;
      targetCabinet?: string;
      warehouse?: WarehouseType;
      requestId?: string;
      requestCode?: string;
    }[]
  >([]);
  const [formError, setFormError] = useState<string>('');
  const [pdfNotice, setPdfNotice] = useState<string>('');

  useEffect(() => {
    if (isOpen && order) {
      const nowToday = new Date().toISOString().split('T')[0];
      setCigCodeInput(isValidOrderCig(order.cigCode) ? order.cigCode.trim().toUpperCase() : '');
      setDdtNumber(
        order.ddtNumber || `DDT-${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`
      );
      setDdtDate(order.ddtDate || nowToday);
      setCarrier(order.carrier || 'Corriere Espresso Nazionale (BRT / GLS / TNT)');
      setPackagesCount(order.packagesCount || 1);
      setPackagingCondition(order.packagingCondition || 'integri');
      setCheckedNotes(
        order.checkedNotes ||
          'Accertata corrispondenza quantitativa e qualitativa tra Ordine, Bolla DDT e beni effettivamente arrivati in magazzino.'
      );
      setCorrespondenceConfirmed(true);
      setGenerateCertificatePdf(true);
      setFormError('');
      setPdfNotice('');
      setItemsChecklist(
        order.items.map((item) => {
          const fallbackBuilding =
            item.targetBuilding && item.targetBuilding !== 'Sede Centrale Cittadella'
              ? item.targetBuilding
              : 'Magazzino Cittadella';
          const resolvedWh =
            item.warehouse ||
            classifyWarehouse(item.targetBuilding || item.targetCabinet, item.name, item.category);
          return {
            itemId: item.itemId,
            itemCode: item.itemCode,
            name: item.name,
            orderedQuantity: Number(item.orderedQuantity ?? item.quantity) || 0,
            quantity: item.receivedQty ?? item.quantity,
            unit: item.unit,
            unitPrice: item.unitPrice,
            checked: item.checked !== false,
            category: item.category || 'cancelleria',
            targetBuilding: fallbackBuilding,
            targetCabinet: item.targetCabinet || 'Scaffale / Reparto',
            warehouse: resolvedWh,
            requestId: item.requestId,
            requestCode: item.requestCode
          };
        })
      );
    }
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

  const roleBadgeLabel =
    currentRole === 'ufficio_acquisti'
      ? 'Ufficio Acquisti'
      : currentRole === 'editor'
      ? 'Editor / Magazzino'
      : 'Compito Magazziniere';

  const toggleItemCheck = (index: number) => {
    setItemsChecklist((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, checked: !item.checked } : item))
    );
  };

  const checkAllItems = () => {
    const allChecked = itemsChecklist.every((i) => i.checked);
    setItemsChecklist((prev) => prev.map((i) => ({ ...i, checked: !allChecked })));
  };

  const updateItemQty = (index: number, newQty: number) => {
    setItemsChecklist((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, quantity: Math.max(0, newQty) } : item))
    );
  };

  const updateItemLocation = (index: number, building: string, cabinet: string) => {
    setItemsChecklist((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? {
              ...item,
              targetBuilding: building,
              targetCabinet: cabinet,
              warehouse: classifyWarehouse(building || cabinet, item.name, item.category)
            }
          : item
      )
    );
  };

  const checkedCount = itemsChecklist.filter((i) => i.checked).length;
  const isAllChecked = checkedCount === itemsChecklist.length && itemsChecklist.length > 0;
  const isAllMatchingQuantities =
    itemsChecklist.length > 0 &&
    itemsChecklist.every((i) => i.checked && Number(i.quantity) === Number(i.orderedQuantity));
  const cleanCig = cigCodeInput.trim().toUpperCase();
  const hasValidCig = isValidOrderCig(cleanCig);

  const validateBeforeCertificateOrSubmit = (): boolean => {
    setFormError('');
    if (!hasValidCig) {
      setFormError(
        'Codice CIG obbligatorio: inserisci un CIG valido (es. ZB43F9A12B) prima di completare il riscontro o stampare il Certificato RUP.'
      );
      return false;
    }
    if (!ddtNumber.trim()) {
      setFormError('Inserisci il numero di Bolla / DDT del fornitore.');
      return false;
    }
    if (checkedCount === 0) {
      setFormError('Devi spuntare almeno un articolo conforme da caricare nella giacenza.');
      return false;
    }
    if (!correspondenceConfirmed) {
      setFormError(
        'Spunta la dichiarazione di verifica della corrispondenza tra Ordine, DDT e beni effettivamente arrivati.'
      );
      return false;
    }
    return true;
  };

  const handleDownloadOnlyCertificatePdf = () => {
    setPdfNotice('');
    if (!validateBeforeCertificateOrSubmit()) return;

    const previewOrderForCert: PurchaseOrder = {
      ...order,
      cigCode: cleanCig,
      ddtNumber: ddtNumber.trim(),
      ddtDate,
      carrier: carrier.trim(),
      packagesCount,
      packagingCondition,
      checkedBy: operatorName,
      checkedDate: ddtDate || todayStr,
      checkedNotes: checkedNotes.trim(),
      regularExecutionCertified: true,
      regularExecutionCertDate: ddtDate || todayStr,
      regularExecutionCertBy: 'Prof. Claudio Simoni (RUP)',
      items: order.items.map((orig, idx) => {
        const verified = itemsChecklist[idx];
        if (!verified) return orig;
        return {
          ...orig,
          orderedQuantity: verified.orderedQuantity,
          receivedQty: verified.quantity,
          checked: verified.checked,
          targetBuilding: verified.targetBuilding || orig.targetBuilding,
          targetCabinet: verified.targetCabinet || orig.targetCabinet
        };
      })
    };

    const res = generateRegularExecutionCertificatePdf({
      order: previewOrderForCert,
      letterheadConfig,
      schoolYear,
      verifierName: operatorName
    });
    setPdfNotice(`Certificato scaricato: ${res.fileName} (con firma in calce del RUP Prof. Claudio Simoni).`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateBeforeCertificateOrSubmit()) return;

    onConfirmDeliveryCheck(order.id, {
      cigCode: cleanCig,
      ddtNumber: ddtNumber.trim(),
      ddtDate,
      carrier: carrier.trim(),
      packagesCount,
      packagingCondition,
      checkedNotes: checkedNotes.trim(),
      correspondenceConfirmed,
      generateCertificatePdf,
      itemsChecked: itemsChecklist
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-300 max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-emerald-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shadow-xs">
              <PackageCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-black text-emerald-950">
                  Verifica Corrispondenza Ordine / DDT / Beni & Certificato RUP
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-200 text-emerald-900 border border-emerald-300">
                  {roleBadgeLabel}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 font-medium">
                Riscontra Bolla DDT, quantità ordinate e arrivate, quindi genera il Certificato di Regolare Esecuzione con firma in calce del RUP.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Order Reference & Mandatory CIG Banner */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-300">
              {order.orderNumber}
            </span>
            <div className="flex items-center space-x-1.5">
              <span className="font-bold text-slate-700">CIG *:</span>
              <input
                type="text"
                value={cigCodeInput}
                onChange={(e) => {
                  setCigCodeInput(e.target.value.toUpperCase());
                  if (formError) setFormError('');
                }}
                placeholder="Inserisci CIG"
                className={`w-32 px-2 py-0.5 rounded border font-mono text-xs font-bold uppercase ${
                  hasValidCig
                    ? 'bg-white border-slate-300 text-indigo-900'
                    : 'bg-rose-50 border-rose-400 text-rose-900'
                }`}
              />
            </div>
            <span className="text-slate-700">
              Fornitore: <strong className="text-slate-950">{order.supplierName}</strong>
            </span>
          </div>
          <div className="text-[11px] text-slate-600">
            Operatore: <strong className="text-emerald-900">{operatorName}</strong>
          </div>
        </div>

        {/* Compliance Summary Notice */}
        <div className="px-6 py-2 bg-blue-50/70 border-b border-blue-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-blue-900 font-medium">
          <div className="flex items-center space-x-1.5">
            <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
            <span>
              <strong>Controllo Regolare Esecuzione:</strong> verifica la corrispondenza esatta tra Ordine, DDT e merce pervenuta prima dell&apos;attestazione del RUP (<strong>Prof. Claudio Simoni</strong>).
            </span>
          </div>
          {isAllMatchingQuantities ? (
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold">
              <CheckCircle2 className="w-3 h-3" />
              <span>Corrispondenza Integrale (100%)</span>
            </span>
          ) : (
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold">
              <AlertTriangle className="w-3 h-3" />
              <span>Verifica scostamenti / note</span>
            </span>
          )}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-5 text-xs">
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center space-x-2 font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {pdfNotice && (
            <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-900 flex items-center space-x-2 font-semibold">
              <Award className="w-4 h-4 text-indigo-700 shrink-0" />
              <span>{pdfNotice}</span>
            </div>
          )}

          {/* Sezione 1: Dati Documento di Trasporto (DDT / Bolla) */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <h4 className="font-bold text-slate-900 flex items-center space-x-1.5 text-xs">
              <FileCheck className="w-4 h-4 text-emerald-700" />
              <span>Dati Documento di Trasporto (DDT / Bolla Fornitore)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">N. Bolla / DDT Fornitore *</label>
                <div className="relative">
                  <Hash className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={ddtNumber}
                    onChange={(e) => setDdtNumber(e.target.value)}
                    placeholder="es. DDT-2026/8412"
                    className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Data Bolla / Arrivo *</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="date"
                    value={ddtDate}
                    onChange={(e) => setDdtDate(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 bg-white font-medium"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Numero Colli Scaricati</label>
                <input
                  type="number"
                  min="1"
                  value={packagesCount}
                  onChange={(e) => setPackagesCount(parseInt(e.target.value, 10) || 1)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 bg-white font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vettore / Corriere</label>
                <div className="relative">
                  <Truck className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    placeholder="es. BRT, GLS, Consegna diretta..."
                    className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Stato Integrità Imballi</label>
                <select
                  value={packagingCondition}
                  onChange={(e) => setPackagingCondition(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-2 focus:ring-emerald-500 font-semibold"
                >
                  <option value="integri">✓ Imballi Integri e Sigillati</option>
                  <option value="con_riserva">⚠️ Ricevuto con Riserva di Controllo</option>
                  <option value="danneggiati">✗ Imballi Visibilmente Danneggiati</option>
                </select>
              </div>
            </div>
          </div>

          {/* Sezione 2: Riscontro Analitico Ordine vs DDT vs Beni Arrivati */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-900 text-xs flex items-center space-x-1.5">
                  <Boxes className="w-4 h-4 text-emerald-700" />
                  <span>
                    Confronto Ordine / DDT / Beni Arrivati ({checkedCount} di {itemsChecklist.length} conformi)
                  </span>
                </h4>
                <p className="text-[11px] text-slate-500">
                  Verifica per ogni riga la quantità ordinata rispetto alla quantità arrivata riportata sul DDT.
                </p>
              </div>

              <button
                type="button"
                onClick={checkAllItems}
                className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 underline cursor-pointer"
              >
                {isAllChecked ? 'Deseleziona Tutto' : '✓ Spunta Tutti gli Articoli'}
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 shadow-2xs">
              {itemsChecklist.map((item, index) => {
                const qtyDiff = Number(item.quantity) - Number(item.orderedQuantity);
                const isQtyMatched = item.checked && qtyDiff === 0;
                return (
                  <div
                    key={index}
                    className={`p-3.5 transition-colors ${
                      item.checked ? 'bg-emerald-50/40' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start space-x-3 flex-1">
                        <button
                          type="button"
                          onClick={() => toggleItemCheck(index)}
                          className="mt-0.5 text-emerald-600 hover:text-emerald-800 focus:outline-none cursor-pointer"
                          title={item.checked ? 'Rimuovi spunta' : 'Spunta come conforme'}
                        >
                          {item.checked ? (
                            <CheckSquare className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                          ) : (
                            <Square className="w-5 h-5 text-slate-300 hover:text-slate-500" />
                          )}
                        </button>

                        <div className="space-y-1.5 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900 text-xs">{item.name}</span>
                            <span className="font-mono text-[10.5px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                              {order.orderNumber}
                            </span>
                            {isQtyMatched ? (
                              <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                ✓ Corrispondente (Ordine = DDT = Arrivo)
                              </span>
                            ) : item.checked ? (
                              <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                ⚠ Differenza: {qtyDiff > 0 ? `+${qtyDiff}` : qtyDiff} {item.unit}
                              </span>
                            ) : (
                              <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                Non caricato
                              </span>
                            )}
                          </div>

                          {/* Confronto Ordinati vs DDT Arrivati */}
                          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                            <div className="px-2 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-semibold flex items-center space-x-1">
                              <span>Ordinati ({order.orderNumber}):</span>
                              <strong className="text-slate-900 font-mono">
                                {item.orderedQuantity} {item.unit}
                              </strong>
                            </div>

                            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

                            <div className="px-2 py-1 rounded-md bg-emerald-100 border border-emerald-300 font-semibold text-emerald-950 flex items-center space-x-1">
                              <span>Arrivati (DDT):</span>
                              <strong className="text-emerald-900 font-mono">
                                +{item.quantity} {item.unit}
                              </strong>
                            </div>
                          </div>

                          {/* Collocazione a magazzino */}
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 pt-1">
                            <span className="font-semibold text-slate-700 flex items-center space-x-1">
                              <Building className="w-3 h-3 text-slate-400" />
                              <span>Stoccaggio:</span>
                            </span>
                            {(() => {
                              const whBadge = getWarehouseBadgeInfo(
                                item.targetBuilding || item.targetCabinet,
                                item.name,
                                item.category,
                                item.warehouse
                              );
                              return (
                                <span
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${whBadge.badgeClass}`}
                                >
                                  <span>{whBadge.icon}</span>
                                  <span>{whBadge.name}</span>
                                </span>
                              );
                            })()}
                            <select
                              value={item.targetBuilding}
                              onChange={(e) =>
                                updateItemLocation(index, e.target.value, item.targetCabinet || '')
                              }
                              className="px-2 py-0.5 border border-slate-300 rounded text-[11px] bg-white text-slate-700 font-medium"
                            >
                              {item.targetBuilding && !SCHOOL_BUILDINGS.includes(item.targetBuilding as any) && (
                                <option value={item.targetBuilding}>{item.targetBuilding}</option>
                              )}
                              {SCHOOL_BUILDINGS.map((b) => (
                                <option key={b} value={b}>
                                  {b}
                                </option>
                              ))}
                            </select>

                            <input
                              type="text"
                              value={item.targetCabinet || ''}
                              onChange={(e) =>
                                updateItemLocation(
                                  index,
                                  item.targetBuilding || 'Magazzino Cittadella',
                                  e.target.value
                                )
                              }
                              placeholder="Scaffale / Settore..."
                              className="px-2 py-0.5 border border-slate-300 rounded text-[11px] bg-white text-slate-700 w-44"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Quantità arrivata certificata */}
                      <div className="flex flex-col items-end shrink-0 pl-2">
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">
                          Q.tà Arrivata ({item.unit})
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={item.quantity}
                          onChange={(e) => updateItemQty(index, parseInt(e.target.value, 10) || 0)}
                          disabled={!item.checked}
                          className={`w-20 px-2 py-1 border rounded-lg text-xs font-bold text-center ${
                            item.checked
                              ? 'border-emerald-400 bg-white text-emerald-950 focus:ring-2 focus:ring-emerald-500'
                              : 'border-slate-200 bg-slate-100 text-slate-400'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Note di controllo */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Note di Consegna / Riscontro DDT</label>
            <textarea
              rows={2}
              value={checkedNotes}
              onChange={(e) => setCheckedNotes(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 bg-white"
              placeholder="Eventuali note su difetti, differenze quantitative, riserve, ecc."
            />
          </div>

          {/* Conferma corrispondenza + Certificato Regolare Esecuzione RUP */}
          <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2.5">
            <label className="flex items-start space-x-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={correspondenceConfirmed}
                onChange={(e) => {
                  setCorrespondenceConfirmed(e.target.checked);
                  if (formError) setFormError('');
                }}
                className="w-4 h-4 mt-0.5 text-indigo-700 rounded border-slate-300 focus:ring-indigo-500"
              />
              <span className="text-xs font-bold text-indigo-950 leading-snug">
                Dichiaro di aver verificato la piena corrispondenza tra Buono d&apos;Ordine ({order.orderNumber}), Documento di Trasporto (DDT) e beni effettivamente arrivati (Art. 116 D.Lgs. 36/2023).
              </span>
            </label>

            <label className="flex items-start space-x-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={generateCertificatePdf}
                onChange={(e) => setGenerateCertificatePdf(e.target.checked)}
                className="w-4 h-4 mt-0.5 text-emerald-700 rounded border-slate-300 focus:ring-emerald-500"
              />
              <span className="text-[11px] font-semibold text-slate-700 leading-snug">
                Genera e scarica automaticamente il <strong>Certificato di Regolare Esecuzione (PDF)</strong> con <strong>firma in calce del RUP (Prof. Claudio Simoni)</strong> alla conferma.
              </span>
            </label>
          </div>

          {/* Footer buttons */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] text-slate-500 font-medium">
              Articoli riscontrati: <strong className="text-emerald-900">{checkedCount}</strong> su{' '}
              {itemsChecklist.length}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Annulla
              </button>

              <button
                type="button"
                id="btn-print-regular-execution-cert"
                onClick={handleDownloadOnlyCertificatePdf}
                className="px-3.5 py-2 bg-indigo-700 hover:bg-indigo-800 text-white rounded-lg text-xs font-bold shadow-2xs transition-colors flex items-center space-x-1.5 cursor-pointer"
                title="Genera e scarica subito il Certificato di Regolare Esecuzione PDF con firma in calce del RUP"
              >
                <Printer className="w-4 h-4 text-indigo-200" />
                <span>Stampa Certificato RUP (PDF)</span>
              </button>

              <button
                type="submit"
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-black shadow-sm transition-colors flex items-center space-x-1.5 cursor-pointer"
              >
                <PackageCheck className="w-4 h-4" />
                <span>Conferma Carico & Genera Certificato</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
