import React, { useState, useMemo } from 'react';
import { PurchaseOrder, OrderStatus, Supplier, UserRole } from '../types';
import { 
  ShoppingCart, 
  Search, 
  Filter, 
  Download, 
  Printer, 
  CheckCircle2, 
  Clock, 
  Truck, 
  FileText, 
  Building, 
  Building2, 
  Calendar, 
  Plus, 
  ExternalLink,
  Coins,
  ShieldCheck,
  PackageCheck,
  RotateCcw,
  Eye,
  Award
} from 'lucide-react';
import { downloadPurchaseOrderWordDocx } from '../utils/orderWordExport';
import { calculateOrderIvaBreakdown } from '../utils/ivaBreakdown';
import { generateRegularExecutionCertificatePdf } from '../utils/regularExecutionCertificatePdf';

interface AllOrdersSpaceProps {
  orders: PurchaseOrder[];
  suppliers: Supplier[];
  schoolYear: string;
  currentRole: UserRole;
  onOpenCreateOrder: () => void;
  onOpenAddSupplier: () => void;
  onOpenPrintModal: (orderId?: string) => void;
  onOpenDeliveryCheckModal: (order: PurchaseOrder) => void;
  onCancelOrder?: (orderId: string) => void;
}

export const AllOrdersSpace: React.FC<AllOrdersSpaceProps> = ({
  orders,
  suppliers,
  schoolYear,
  currentRole,
  onOpenCreateOrder,
  onOpenAddSupplier,
  onOpenPrintModal,
  onOpenDeliveryCheckModal,
  onCancelOrder
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [supplierFilter, setSupplierFilter] = useState<string>('all');
  const [buildingFilter, setBuildingFilter] = useState<string>('all');
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState<string | null>(null);

  // Filtered orders list
  const filteredOrders = useMemo(() => {
    return orders.filter(ord => {
      const matchesStatus = statusFilter === 'all' || ord.status === statusFilter;
      const matchesSupplier = supplierFilter === 'all' || ord.supplierName.toLowerCase() === supplierFilter.toLowerCase();
      const matchesBuilding = buildingFilter === 'all' || 
        ord.items.some(it => (it.targetBuilding || '').toLowerCase().includes(buildingFilter.toLowerCase()));

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        ord.orderNumber.toLowerCase().includes(q) ||
        ord.cigCode.toLowerCase().includes(q) ||
        ord.supplierName.toLowerCase().includes(q) ||
        (ord.financialChapter || '').toLowerCase().includes(q) ||
        (ord.ddtNumber || '').toLowerCase().includes(q) ||
        ord.items.some(i => i.name.toLowerCase().includes(q) || (i.itemCode || '').toLowerCase().includes(q));

      return matchesStatus && matchesSupplier && matchesBuilding && matchesSearch;
    }).sort((a, b) => {
      const matchA = a.orderNumber.match(/ORD[- /]?0*(\d+)[/|-]?(\d*)/i);
      const matchB = b.orderNumber.match(/ORD[- /]?0*(\d+)[/|-]?(\d*)/i);
      if (matchA && matchB) {
        const yrA = matchA[2] ? parseInt(matchA[2], 10) : 26;
        const yrB = matchB[2] ? parseInt(matchB[2], 10) : 26;
        if (yrA !== yrB) return yrA - yrB;
        return parseInt(matchA[1], 10) - parseInt(matchB[1], 10);
      }
      return a.orderNumber.localeCompare(b.orderNumber);
    });
  }, [orders, statusFilter, supplierFilter, buildingFilter, searchQuery]);

  // Summary Metrics
  const stats = useMemo(() => {
    const totalCount = orders.length;
    const pendingDelivery = orders.filter(o => o.status === 'inviato_fornitore' || o.status === 'in_spedizione').length;
    const delivered = orders.filter(o => o.status === 'consegnato_caricato').length;
    const totalAmount = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const deliveredAmount = orders
      .filter(o => o.status === 'consegnato_caricato')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    return { totalCount, pendingDelivery, delivered, totalAmount, deliveredAmount };
  }, [orders]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['N. Ordine', 'Codice CIG', 'Data Ordine', 'Fornitore', 'Email Fornitore', 'Stato', 'Capitolo', 'Totale Imponibile (€)', 'Totale con IVA (€)', 'Bolla DDT'];
    const rows = filteredOrders.map(o => [
      o.orderNumber,
      o.cigCode,
      o.orderDate,
      `"${o.supplierName.replace(/"/g, '""')}"`,
      o.supplierEmail,
      o.status,
      `"${(o.financialChapter || '').replace(/"/g, '""')}"`,
      o.subtotal.toFixed(2),
      o.totalAmount.toFixed(2),
      o.ddtNumber || 'In attesa'
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const encoded = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encoded);
    link.setAttribute('download', `Registro_Tutti_Ordini_${schoolYear.replace(/[\/\\]/g, '-')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'inviato_fornitore':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <Clock className="w-3 h-3 mr-1 text-blue-600" />
            Trasmesso a Fornitore
          </span>
        );
      case 'in_spedizione':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
            <Truck className="w-3 h-3 mr-1 text-amber-700" />
            In Spedizione Corriere
          </span>
        );
      case 'consegnato_caricato':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
            Consegnato & Caricato
          </span>
        );
      case 'annullato':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
            Annullato
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-900 text-white flex items-center justify-center shadow-xs">
              <PackageCheck className="w-5 h-5 text-indigo-100" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-base font-bold text-slate-900">
                  Spazio Tutti gli Ordini Fatti (MePA / Consip)
                </h1>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  A.S. {schoolYear}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Archivio storico completo di tutti i buoni d'ordine emessi dall'Assistente Amministrativo con codice CIG (L. 136/2010), bolle DDT e carichi a magazzino.
              </p>
            </div>
          </div>
        </div>

        {/* Global Space Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-space-add-supplier"
            onClick={onOpenAddSupplier}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg border border-slate-200 flex items-center space-x-1.5 transition-colors"
          >
            <Building className="w-3.5 h-3.5 text-slate-600" />
            <span>Aggiungi Fornitore</span>
          </button>

          <button
            id="btn-space-export-csv"
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg border border-slate-200 flex items-center space-x-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>Esporta CSV</span>
          </button>

          <button
            id="btn-space-create-order"
            onClick={onOpenCreateOrder}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center space-x-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Nuovo Ordine Fornitore</span>
          </button>
        </div>
      </div>

      {/* Statistics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Totale Ordini Fatti</span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-black text-slate-900">{stats.totalCount}</span>
            <span className="text-xs text-slate-400 font-medium">ordini</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-blue-200 shadow-2xs bg-blue-50/30">
          <span className="text-[11px] font-semibold text-blue-800 uppercase tracking-wider block">In Attesa Consegna</span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-black text-blue-900">{stats.pendingDelivery}</span>
            <span className="text-xs text-blue-600 font-medium">in transito</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-emerald-200 shadow-2xs bg-emerald-50/30">
          <span className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider block">Consegnati & Caricati</span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-black text-emerald-900">{stats.delivered}</span>
            <span className="text-xs text-emerald-600 font-medium">a magazzino</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-indigo-200 shadow-2xs bg-indigo-50/30">
          <span className="text-[11px] font-semibold text-indigo-800 uppercase tracking-wider block">Totale Impegnato / Speso</span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-black text-indigo-950">€ {stats.totalAmount.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cerca per N. Ordine, CIG, Fornitore, Articolo, DDT..."
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Supplier Selector */}
          <div className="w-full md:w-56">
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-white focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Tutti i Fornitori ({orders.length})</option>
              {Array.from(new Set(orders.map(o => o.supplierName))).map(supName => (
                <option key={supName} value={supName}>{supName}</option>
              ))}
            </select>
          </div>

          {/* Building Selector */}
          <div className="w-full md:w-52">
            <select
              value={buildingFilter}
              onChange={(e) => setBuildingFilter(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-white focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Tutte le Sedi / Plessi</option>
              <option value="Centrale">Sede Centrale Cittadella</option>
              <option value="Meda">Sede Via Meda</option>
            </select>
          </div>
        </div>

        {/* Quick Filter Buttons for Status */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pt-1 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-400 mr-1 uppercase">Stato:</span>
          {[
            { id: 'all', label: 'Tutti gli Ordini', count: orders.length },
            { id: 'inviato_fornitore', label: 'Trasmesso a Fornitore', count: orders.filter(o => o.status === 'inviato_fornitore').length },
            { id: 'in_spedizione', label: 'In Spedizione', count: orders.filter(o => o.status === 'in_spedizione').length },
            { id: 'consegnato_caricato', label: 'Consegnati & Caricati', count: orders.filter(o => o.status === 'consegnato_caricato').length },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      {/* Orders List Container */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center shadow-xs space-y-3">
          <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">
            {orders.length === 0 ? 'Nessun Ordine di Acquisto Registrato' : 'Nessun ordine trovato'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {orders.length === 0 
              ? `Tutti gli ordini sono azzerati per l'avvio dell'A.S. ${schoolYear}. I buoni d'ordine verranno emessi dall'Ufficio Acquisti solo per le richieste formalmente approvate dal DSGA.`
              : 'Non ci sono ordini d\'acquisto corrispondenti ai filtri impostati.'}
          </p>
          {orders.length > 0 && (
            <button
              onClick={() => { setSearchQuery(''); setStatusFilter('all'); setSupplierFilter('all'); setBuildingFilter('all'); }}
              className="px-4 py-2 text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              Reimposta Filtri
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const isDelivered = order.status === 'consegnato_caricato';
            const isPending = order.status === 'inviato_fornitore' || order.status === 'in_spedizione';

            return (
              <div 
                key={order.id} 
                className="bg-white rounded-xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all p-5 space-y-4"
              >
                {/* Order Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-md bg-slate-900 text-white">
                      {order.orderNumber}
                    </span>
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-blue-100 text-blue-900 border border-blue-200">
                      CIG: {order.cigCode}
                    </span>
                    {order.items.length > 1 && (
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                        Ordine Collettivo ({order.items.length} articoli)
                      </span>
                    )}
                    {getStatusBadge(order.status)}
                  </div>

                  <div className="flex items-center space-x-3 text-xs text-slate-500">
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Emesso: <strong>{order.orderDate}</strong></span>
                    </span>
                    {order.expectedDeliveryDate && (
                      <span>• Previsto: <strong>{order.expectedDeliveryDate}</strong></span>
                    )}
                  </div>
                </div>

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* Supplier & Details Column */}
                  <div className="md:col-span-4 space-y-2 text-xs border-r border-slate-100 pr-2">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Fornitore Affidatario</span>
                      <strong className="text-slate-900 text-sm">{order.supplierName}</strong>
                      {order.supplierPiva && (
                        <p className="text-slate-600 text-[11px] font-mono">P.IVA: {order.supplierPiva}</p>
                      )}
                      {order.supplierAddress && (
                        <p className="text-slate-500 text-[10px] truncate">{order.supplierAddress}</p>
                      )}
                      <p className="text-slate-500 text-[11px] truncate">{order.supplierEmail}</p>
                    </div>

                    <div className="pt-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Capitolo di Spesa</span>
                      <span className="font-medium text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 inline-block text-[11px]">
                        {order.financialChapter || 'A01/01 Funzionamento Generale'}
                      </span>
                    </div>

                    {order.ddtNumber && (
                      <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-950 text-[11px] space-y-0.5">
                        <div className="flex items-center space-x-1 font-bold">
                          <PackageCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Bolla / DDT N. {order.ddtNumber}</span>
                        </div>
                        <p className="text-slate-600">
                          Data DDT: {order.ddtDate || order.actualDeliveryDate} • Corriere: {order.carrier || 'Diretto'}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Items List Column */}
                  <div className="md:col-span-5 space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Articoli Inclusi nell'Ordine ({order.items.length})
                    </span>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {order.items.map((it, idx) => (
                        <div key={idx} className="p-2 bg-slate-50 rounded-lg border border-slate-100 text-xs flex items-center justify-between">
                          <div className="min-w-0 pr-2">
                            <p className="font-bold text-slate-800 truncate">{it.name}</p>
                            <div className="flex items-center space-x-2 text-[10px] text-slate-500">
                              <span className="font-mono">{it.itemCode}</span>
                              {it.targetBuilding && <span>• {it.targetBuilding}</span>}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-bold text-slate-900">{it.quantity} {it.unit}</span>
                            <span className="text-[10px] text-slate-500 block">€ {it.total.toFixed(2)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Totals & Action Buttons Column */}
                  <div className="md:col-span-3 flex flex-col justify-between items-end bg-slate-50/70 p-3 rounded-xl border border-slate-100">
                    {(() => {
                      const breakdown = calculateOrderIvaBreakdown(
                        order.items,
                        order.ivaRate ?? 22,
                        order.subtotal,
                        order.totalAmount
                      );
                      return (
                        <div className="w-full space-y-1 text-[11px]">
                          <div className="flex justify-between text-slate-600">
                            <span>Imponibile:</span>
                            <span className="font-mono font-semibold">€ {breakdown.subtotal.toFixed(2)}</span>
                          </div>
                          {breakdown.allRates.map((entry) => (
                            <div
                              key={entry.rate}
                              className={`flex justify-between ${
                                entry.ivaAmount > 0 ? 'text-slate-700 font-medium' : 'text-slate-400'
                              }`}
                            >
                              <span>IVA {entry.rate}%:</span>
                              <span className="font-mono">€ {entry.ivaAmount.toFixed(2)}</span>
                            </div>
                          ))}
                          <div className="flex justify-between text-indigo-800 font-bold border-t border-slate-200 pt-1">
                            <span>Totale IVA:</span>
                            <span className="font-mono">€ {breakdown.totalIva.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between items-baseline border-t border-slate-300 pt-1">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Totale Ordine</span>
                            <span className="text-base font-black text-slate-900 font-mono">
                              € {breakdown.totalAmount.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Action Buttons */}
                    <div className="w-full pt-3 space-y-2">
                      {/* Scarica il tuo Ordine in Word (.docx) */}
                      <button
                        id={`btn-download-order-${order.id}`}
                        onClick={() => downloadPurchaseOrderWordDocx(order, schoolYear)}
                        className="w-full px-3 py-1.5 text-xs font-bold text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200 rounded-lg shadow-2xs flex items-center justify-center space-x-1.5 transition-colors"
                        title="Scarica e stampa il Buono d'Ordine ufficiale in Word (.docx)"
                      >
                        <Download className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Stampa Ordine in Word (.docx)</span>
                      </button>

                      {/* Stampa / Anteprima */}
                      <button
                        id={`btn-print-order-${order.id}`}
                        onClick={() => onOpenPrintModal(order.id)}
                        className="w-full px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg shadow-2xs flex items-center justify-center space-x-1.5 transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5 text-slate-500" />
                        <span>Stampa Buono</span>
                      </button>

                      {/* Certificato di Regolare Esecuzione (RUP PDF) per ordini consegnati */}
                      {isDelivered && (
                        <button
                          type="button"
                          id={`btn-all-orders-cert-rup-${order.id}`}
                          onClick={() =>
                            generateRegularExecutionCertificatePdf({
                              order,
                              schoolYear,
                              verifierName: order.checkedBy
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs font-bold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg shadow-2xs flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                          title="Genera e scarica il Certificato di Regolare Esecuzione (PDF) con firma in calce del RUP"
                        >
                          <Award className="w-3.5 h-3.5 text-amber-300" />
                          <span>Certificato Reg. Esecuzione (RUP PDF)</span>
                        </button>
                      )}

                      {/* Controllo Bolla & Carico per magazziniere */}
                      {isPending && (
                        <button
                          id={`btn-check-ddt-${order.id}`}
                          onClick={() => onOpenDeliveryCheckModal(order)}
                          className="w-full px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-2xs flex items-center justify-center space-x-1.5 transition-colors"
                          title="Verifica DDT e carica le scorte a magazzino"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          <span>Verifica Bolla & Carico</span>
                        </button>
                      )}

                      {/* Annulla Ordine per riportare le richieste tra gli ordini da emettere */}
                      {!isDelivered && order.status !== 'annullato' && onCancelOrder && (
                        <div className="pt-2 border-t border-slate-200 space-y-2 text-left">
                          <button
                            type="button"
                            onClick={() => setConfirmCancelOrderId(confirmCancelOrderId === order.id ? null : order.id)}
                            className="w-full py-1.5 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Annulla Ordine</span>
                          </button>
                          {confirmCancelOrderId === order.id && (
                            <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg space-y-1.5">
                              <p className="text-[10px] text-rose-900 leading-snug">
                                Annullare l&apos;ordine e riportare le richieste tra gli <strong>ordini da emettere (schede verdi)</strong>?
                              </p>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onCancelOrder(order.id);
                                    setConfirmCancelOrderId(null);
                                  }}
                                  className="flex-1 py-1 px-2 bg-rose-600 hover:bg-rose-700 text-white rounded text-[10px] font-bold flex items-center justify-center space-x-1 cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>Conferma</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelOrderId(null)}
                                  className="py-1 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded text-[10px] font-semibold cursor-pointer"
                                >
                                  Chiudi
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
