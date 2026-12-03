import React, { useState, useMemo } from 'react';
import {
  PurchaseOrder,
  OrderStatus,
  UserRole,
  SchoolLetterheadConfig
} from '../types';
import {
  Archive,
  ArchiveRestore,
  Search,
  Download,
  Printer,
  CheckCircle2,
  Clock,
  Truck,
  Building2,
  Calendar,
  FileDown,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  ArrowLeft,
  X,
  FolderArchive,
  Award
} from 'lucide-react';
import { downloadPurchaseOrderWordDocx } from '../utils/orderWordExport';
import { calculateOrderIvaBreakdown } from '../utils/ivaBreakdown';
import { generateRegularExecutionCertificatePdf } from '../utils/regularExecutionCertificatePdf';
import { SchoolLetterhead } from './SchoolLetterhead';

interface SentOrdersArchiveProps {
  orders: PurchaseOrder[];
  schoolYear: string;
  currentRole: UserRole;
  letterheadConfig?: SchoolLetterheadConfig | null;
  onOpenPrintModal: (orderId: string) => void;
  onToggleArchiveOrder: (orderId: string, archive: boolean) => void;
  onBackToOrders?: () => void;
}

const SENT_STATUSES: OrderStatus[] = [
  'inviato_fornitore',
  'in_spedizione',
  'consegnato_caricato'
];

export const SentOrdersArchive: React.FC<SentOrdersArchiveProps> = ({
  orders,
  schoolYear,
  currentRole,
  letterheadConfig,
  onOpenPrintModal,
  onToggleArchiveOrder,
  onBackToOrders
}) => {
  // Sicurezza profilo: spazio riservato esclusivamente a DS, DSGA, Ufficio Acquisti (ed Editor)
  if (currentRole === 'referente') {
    return null;
  }

  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<string>('tutti_inviati');
  const [supplierFilter, setSupplierFilter] = useState<string>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [showRegisterPrintModal, setShowRegisterPrintModal] = useState<boolean>(false);
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<string, boolean>>({});

  // Tutti gli ordini inviati (trasmessi a fornitore, in spedizione, consegnati/caricati o già archiviati)
  const sentOrders = useMemo(() => {
    return orders.filter(
      (ord) => SENT_STATUSES.includes(ord.status) || Boolean(ord.archived)
    );
  }, [orders]);

  const uniqueSuppliers = useMemo(() => {
    return Array.from(
      new Set(sentOrders.map((o) => o.supplierName).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
  }, [sentOrders]);

  const uniqueChapters = useMemo(() => {
    return Array.from(
      new Set(
        sentOrders
          .map((o) => o.financialChapter || 'A01/01 - Didattica e cancelleria')
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b));
  }, [sentOrders]);

  const filteredOrders = useMemo(() => {
    return sentOrders
      .filter((ord) => {
        if (viewMode === 'archiviati' && !ord.archived) return false;
        if (viewMode === 'attivi_inviati' && ord.archived) return false;
        if (
          (viewMode === 'inviato_fornitore' ||
            viewMode === 'in_spedizione' ||
            viewMode === 'consegnato_caricato') &&
          ord.status !== viewMode
        ) {
          return false;
        }

        if (
          supplierFilter !== 'all' &&
          ord.supplierName.toLowerCase() !== supplierFilter.toLowerCase()
        ) {
          return false;
        }

        const ch = ord.financialChapter || 'A01/01 - Didattica e cancelleria';
        if (chapterFilter !== 'all' && ch !== chapterFilter) {
          return false;
        }

        if (dateFrom && (ord.orderDate || '') < dateFrom) return false;
        if (dateTo && (ord.orderDate || '') > dateTo) return false;

        const q = searchQuery.toLowerCase().trim();
        if (!q) return true;
        return (
          ord.orderNumber.toLowerCase().includes(q) ||
          ord.cigCode.toLowerCase().includes(q) ||
          ord.supplierName.toLowerCase().includes(q) ||
          (ord.supplierPiva || '').toLowerCase().includes(q) ||
          (ord.financialChapter || '').toLowerCase().includes(q) ||
          (ord.ddtNumber || '').toLowerCase().includes(q) ||
          (ord.createdBy || '').toLowerCase().includes(q) ||
          ord.items.some(
            (i) =>
              i.name.toLowerCase().includes(q) ||
              (i.itemCode || '').toLowerCase().includes(q)
          )
        );
      })
      .sort((a, b) => {
        // Ordina dal più recente per data ordine, poi numero ordine decrescente
        const dateCmp = (b.orderDate || '').localeCompare(a.orderDate || '');
        if (dateCmp !== 0) return dateCmp;
        return b.orderNumber.localeCompare(a.orderNumber);
      });
  }, [sentOrders, viewMode, supplierFilter, chapterFilter, dateFrom, dateTo, searchQuery]);

  const stats = useMemo(() => {
    const totalSent = sentOrders.length;
    const archivedCount = sentOrders.filter((o) => Boolean(o.archived)).length;
    const inTransitCount = sentOrders.filter(
      (o) => o.status === 'inviato_fornitore' || o.status === 'in_spedizione'
    ).length;
    const deliveredCount = sentOrders.filter(
      (o) => o.status === 'consegnato_caricato'
    ).length;
    const totalSentAmount = sentOrders.reduce(
      (sum, o) => sum + (o.totalAmount || 0),
      0
    );
    const filteredAmount = filteredOrders.reduce(
      (sum, o) => sum + (o.totalAmount || 0),
      0
    );
    return {
      totalSent,
      archivedCount,
      inTransitCount,
      deliveredCount,
      totalSentAmount,
      filteredAmount
    };
  }, [sentOrders, filteredOrders]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setViewMode('tutti_inviati');
    setSupplierFilter('all');
    setChapterFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  const handleExportCSV = () => {
    const headers = [
      'N. Ordine',
      'Data Ordine',
      'Codice CIG',
      'Fornitore',
      'P.IVA Fornitore',
      'Email / PEC',
      'Capitolo di Spesa',
      'Stato',
      'Archiviato',
      'Data Archiviazione',
      'Imponibile (€)',
      'IVA %',
      'Totale c/IVA (€)',
      'DDT / Bolla',
      'Articoli'
    ];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      o.orderDate,
      o.cigCode,
      `"${o.supplierName.replace(/"/g, '""')}"`,
      o.supplierPiva || '',
      o.supplierEmail || '',
      `"${(o.financialChapter || '').replace(/"/g, '""')}"`,
      o.status,
      o.archived ? 'SI' : 'NO',
      o.archivedAt || '',
      o.subtotal.toFixed(2).replace('.', ','),
      String(o.ivaRate),
      o.totalAmount.toFixed(2).replace('.', ','),
      o.ddtNumber || 'In attesa',
      `"${o.items.map((i) => `${i.quantity} ${i.unit} ${i.name}`).join(' | ').replace(/"/g, '""')}"`
    ]);

    const csvBody = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Archivio_Ordini_Inviati_${schoolYear.replace(/[\/\\]/g, '-')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
            In Spedizione
          </span>
        );
      case 'consegnato_caricato':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
            Consegnato & Caricato
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  const toggleExpandItems = (orderId: string) => {
    setExpandedOrderIds((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header Istituzionale Spazio Archiviazione */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start space-x-3">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shadow-xs shrink-0">
            <FolderArchive className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-extrabold text-slate-900">
                Archivio Ordini Inviati
              </h1>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                A.S. {schoolYear}
              </span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 flex items-center space-x-1">
                <ShieldCheck className="w-3 h-3 text-indigo-600" />
                <span>Riservato DS • DSGA • Ufficio Acquisti</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Fascicolo digitale permanente di tutti i buoni d&apos;ordine inviati ai fornitori (MePA / Consip), con codice CIG,
              capitolo di spesa, riscontro DDT, stampa ufficiale e gestione archiviazione fascicolo.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onBackToOrders && (
            <button
              type="button"
              id="btn-archive-back-to-orders"
              onClick={onBackToOrders}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg border border-slate-200 flex items-center space-x-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Gestione Ordini Attivi</span>
            </button>
          )}

          <button
            type="button"
            id="btn-archive-export-csv"
            onClick={handleExportCSV}
            disabled={filteredOrders.length === 0}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-bold rounded-lg border border-slate-200 flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>Esporta CSV ({filteredOrders.length})</span>
          </button>

          <button
            type="button"
            id="btn-archive-print-register"
            onClick={() => setShowRegisterPrintModal(true)}
            disabled={filteredOrders.length === 0}
            className="px-4 py-2 bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-indigo-100" />
            <span>Stampa Registro Archiviati</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
            Totale Ordini Inviati
          </span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-black text-slate-900">{stats.totalSent}</span>
            <span className="text-xs text-slate-400 font-medium">trasmessi</span>
          </div>
        </div>

        <div className="bg-indigo-50/40 p-4 rounded-xl border border-indigo-200 shadow-2xs">
          <span className="text-[11px] font-semibold text-indigo-800 uppercase tracking-wider block">
            Archiviati nel Fascicolo
          </span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-black text-indigo-950">{stats.archivedCount}</span>
            <span className="text-xs text-indigo-600 font-medium">fascicolati</span>
          </div>
        </div>

        <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-200 shadow-2xs">
          <span className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider block">
            Consegnati / In Corso
          </span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-black text-emerald-900">{stats.deliveredCount}</span>
            <span className="text-xs text-slate-500 font-medium">/ {stats.inTransitCount} in attesa</span>
          </div>
        </div>

        <div className="bg-blue-50/60 text-blue-950 p-4 rounded-xl border border-blue-200 shadow-2xs">
          <span className="text-[11px] font-semibold text-blue-800 uppercase tracking-wider block">
            Valore Complessivo Inviato
          </span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-black font-mono text-blue-900">
              € {stats.totalSentAmount.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              id="input-archive-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cerca N. Ordine, CIG, Fornitore, DDT, articolo..."
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-white focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">Tutti i Fornitori ({uniqueSuppliers.length})</option>
              {uniqueSuppliers.map((sup) => (
                <option key={sup} value={sup}>
                  {sup}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={chapterFilter}
              onChange={(e) => setChapterFilter(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-white focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">Tutti i Capitoli ({uniqueChapters.length})</option>
              {uniqueChapters.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex items-center gap-1.5">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              title="Data ordine da"
              className="w-1/2 px-2 py-2 border border-slate-200 rounded-lg text-[11px] text-slate-700 bg-white"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              title="Data ordine a"
              className="w-1/2 px-2 py-2 border border-slate-200 rounded-lg text-[11px] text-slate-700 bg-white"
            />
          </div>
        </div>

        {/* Status / Archive View Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex items-center space-x-1.5 overflow-x-auto">
            <span className="text-[11px] font-bold text-slate-400 mr-1 uppercase">Vista:</span>
            {[
              { id: 'tutti_inviati', label: 'Tutti Inviati', count: sentOrders.length },
              { id: 'archiviati', label: 'Fascicolo Archiviati', count: sentOrders.filter((o) => o.archived).length },
              { id: 'attivi_inviati', label: 'Non Archiviati', count: sentOrders.filter((o) => !o.archived).length },
              { id: 'inviato_fornitore', label: 'Trasmessi', count: sentOrders.filter((o) => o.status === 'inviato_fornitore').length },
              { id: 'in_spedizione', label: 'In Spedizione', count: sentOrders.filter((o) => o.status === 'in_spedizione').length },
              { id: 'consegnato_caricato', label: 'Consegnati & Caricati', count: sentOrders.filter((o) => o.status === 'consegnato_caricato').length }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  viewMode === tab.id
                    ? 'bg-indigo-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          {(searchQuery || supplierFilter !== 'all' || chapterFilter !== 'all' || dateFrom || dateTo || viewMode !== 'tutti_inviati') && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-bold text-indigo-700 hover:text-indigo-900 flex items-center space-x-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reimposta filtri</span>
            </button>
          )}
        </div>
      </div>

      {/* Filtered Total Strip */}
      {filteredOrders.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-indigo-50/70 border border-indigo-200 rounded-xl text-xs text-indigo-950">
          <span>
            Visualizzati <strong>{filteredOrders.length}</strong> ordini inviati
          </span>
          <span className="font-mono font-extrabold">
            Totale selezione (c/IVA): € {stats.filteredAmount.toFixed(2)}
          </span>
        </div>
      )}

      {/* Orders Archive Cards */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center shadow-xs space-y-3">
          <Archive className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">
            {sentOrders.length === 0
              ? 'Nessun ordine inviato presente in archivio'
              : 'Nessun ordine corrisponde ai filtri selezionati'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {sentOrders.length === 0
              ? 'Tutti i buoni d\'ordine trasmessi ai fornitori compariranno automaticamente in questo spazio di archiviazione per DS, DSGA e Ufficio Acquisti.'
              : 'Prova a modificare la ricerca, il fornitore, il capitolo di spesa o le date.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredOrders.map((order) => {
            const isExpanded = !!expandedOrderIds[order.id];
            const itemsToShow = isExpanded ? order.items : order.items.slice(0, 3);
            const hasMoreItems = order.items.length > 3;

            return (
              <div
                key={order.id}
                className={`bg-white rounded-xl border shadow-xs p-5 transition-all space-y-4 ${
                  order.archived
                    ? 'border-indigo-300 bg-indigo-50/15'
                    : 'border-slate-200 hover:border-indigo-300'
                }`}
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-md bg-blue-100/80 text-blue-900 border border-blue-200">
                      {order.orderNumber}
                    </span>
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-blue-50 text-blue-900 border border-blue-200">
                      CIG: {order.cigCode}
                    </span>
                    {getStatusBadge(order.status)}
                    {order.archived && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-900 border border-indigo-300">
                        <Archive className="w-3 h-3 mr-1 text-indigo-700" />
                        Archiviato {order.archivedAt ? `il ${order.archivedAt}` : ''}
                      </span>
                    )}
                    {order.items.length > 1 && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        {order.items.length} articoli
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center space-x-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Inviato il: <strong className="text-slate-800">{order.orderDate}</strong></span>
                    </span>
                    {order.actualDeliveryDate && (
                      <span className="text-emerald-700 font-semibold">
                        • Consegnato: {order.actualDeliveryDate}
                      </span>
                    )}
                  </div>
                </div>

                {/* Body Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Supplier & Accounting Metadata */}
                  <div className="lg:col-span-4 space-y-2 text-xs lg:border-r lg:border-slate-100 lg:pr-3">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Fornitore & Estremi
                      </span>
                      <div className="flex items-center space-x-1.5 mt-0.5">
                        <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <strong className="text-slate-900 text-sm">{order.supplierName}</strong>
                      </div>
                      {order.supplierPiva && (
                        <p className="text-[11px] font-mono text-slate-600">P.IVA: {order.supplierPiva}</p>
                      )}
                      {order.supplierEmail && (
                        <p className="text-[11px] text-slate-500 truncate">{order.supplierEmail}</p>
                      )}
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Capitolo di Spesa & Operatore
                      </span>
                      <span className="inline-block mt-0.5 text-[11px] font-semibold text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                        {order.financialChapter || 'A01/01 - Didattica e cancelleria'}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Emesso da: <strong className="text-slate-700">{order.createdBy}</strong>
                      </p>
                      {order.archived && order.archivedBy && (
                        <p className="text-[10px] text-indigo-700 font-medium mt-0.5">
                          Archiviato da: {order.archivedBy}
                        </p>
                      )}
                    </div>

                    {order.ddtNumber && (
                      <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200 text-[11px] text-emerald-900">
                        <div className="flex items-center space-x-1 font-bold">
                          <PackageCheck className="w-3.5 h-3.5 text-emerald-600" />
                          <span>DDT N. {order.ddtNumber}</span>
                        </div>
                        <p className="text-slate-600">
                          Data DDT: {order.ddtDate || order.actualDeliveryDate}
                          {order.checkedBy ? ` • ${order.checkedBy}` : ''}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Items List */}
                  <div className="lg:col-span-5 space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Dettaglio Beni Ordinati ({order.items.length})
                    </span>
                    <div className="space-y-1.5">
                      {itemsToShow.map((it, idx) => (
                        <div
                          key={idx}
                          className="p-2 bg-slate-50 rounded-lg border border-slate-100 text-xs flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 truncate">{it.name}</p>
                            <p className="text-[10px] text-slate-500">
                              <span className="font-mono">{it.itemCode}</span>
                              {it.targetBuilding ? ` • ${it.targetBuilding}` : ''}
                              {it.ivaRate !== undefined ? ` • IVA ${it.ivaRate}%` : ''}
                            </p>
                          </div>
                          <div className="text-right shrink-0 font-mono">
                            <span className="font-bold text-slate-900 block">
                              {it.quantity} {it.unit}
                            </span>
                            <span className="text-[10px] text-slate-500">€ {it.total.toFixed(2)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    {hasMoreItems && (
                      <button
                        type="button"
                        onClick={() => toggleExpandItems(order.id)}
                        className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                      >
                        {isExpanded
                          ? 'Mostra meno articoli'
                          : `Mostra tutti i ${order.items.length} articoli`}
                      </button>
                    )}
                  </div>

                  {/* Totals & Actions */}
                  <div className="lg:col-span-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-3">
                    {(() => {
                      const breakdown = calculateOrderIvaBreakdown(
                        order.items,
                        order.ivaRate ?? 22,
                        order.subtotal,
                        order.totalAmount
                      );
                      return (
                        <div className="space-y-1 text-[11px]">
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
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                              Totale Ordine
                            </span>
                            <span className="text-base font-black font-mono text-slate-900">
                              € {breakdown.totalAmount.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="space-y-1.5">
                      <button
                        type="button"
                        id={`btn-archive-word-${order.id}`}
                        onClick={() => downloadPurchaseOrderWordDocx(order, schoolYear, letterheadConfig)}
                        className="w-full py-1.5 px-3 bg-white hover:bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Scarica Word (.docx)</span>
                      </button>

                      <button
                        type="button"
                        id={`btn-archive-print-${order.id}`}
                        onClick={() => onOpenPrintModal(order.id)}
                        className="w-full py-1.5 px-3 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-slate-500" />
                        <span>Stampa Buono d&apos;Ordine</span>
                      </button>

                      {order.status === 'consegnato_caricato' && (
                        <button
                          type="button"
                          id={`btn-archive-cert-rup-${order.id}`}
                          onClick={() =>
                            generateRegularExecutionCertificatePdf({
                              order,
                              letterheadConfig,
                              schoolYear,
                              verifierName: order.checkedBy
                            })
                          }
                          className="w-full py-1.5 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                          title="Scarica il Certificato di Regolare Esecuzione (PDF) con firma in calce del RUP"
                        >
                          <Award className="w-3.5 h-3.5 text-amber-300" />
                          <span>Certificato Reg. Esecuzione (RUP PDF)</span>
                        </button>
                      )}

                      <button
                        type="button"
                        id={`btn-toggle-archive-${order.id}`}
                        onClick={() => onToggleArchiveOrder(order.id, !order.archived)}
                        className={`w-full py-1.5 px-3 rounded-lg text-[11px] font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer ${
                          order.archived
                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-indigo-700 hover:bg-indigo-800 text-white shadow-2xs'
                        }`}
                      >
                        {order.archived ? (
                          <>
                            <ArchiveRestore className="w-3.5 h-3.5 text-amber-700" />
                            <span>Ripristina in Attivi</span>
                          </>
                        ) : (
                          <>
                            <Archive className="w-3.5 h-3.5 text-indigo-100" />
                            <span>Archivia nel Fascicolo</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Stampa Registro Riepilogativo Ordini Inviati */}
      {showRegisterPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs print:p-0 print:bg-white print:fixed print:inset-0">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden print:border-none print:shadow-none print:max-h-none print:max-w-none print:rounded-none">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between print:hidden">
              <div className="flex items-center space-x-2">
                <Printer className="w-4 h-4 text-indigo-700" />
                <span className="text-sm font-bold text-slate-900">
                  Anteprima Stampa — Registro Archiviazione Ordini Inviati
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-1.5 bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold rounded-lg flex items-center space-x-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Stampa Registro</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowRegisterPrintModal(false)}
                  className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-white text-slate-900 space-y-5 print:p-4 print:overflow-visible">
              <SchoolLetterhead
                config={letterheadConfig}
                documentTypeBadge="ARCHIVIO ORDINI"
                subRightText={
                  <div className="space-y-0.5">
                    <p>A.S. <strong>{schoolYear}</strong></p>
                    <p>Stampa: <strong>{new Date().toLocaleDateString('it-IT')}</strong></p>
                  </div>
                }
              />

              <div className="text-center border-b border-slate-200 pb-3">
                <h2 className="text-base font-black uppercase tracking-wide text-slate-900">
                  Registro Archivio Ordini Inviati
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Riepilogo ordini trasmessi ({filteredOrders.length} documenti) • Totale complessivo c/IVA: <strong>€ {stats.filteredAmount.toFixed(2)}</strong>
                </p>
              </div>

              <table className="w-full text-[11px] text-left border-collapse border border-slate-300">
                <thead className="bg-slate-100 text-slate-800 font-bold">
                  <tr>
                    <th className="p-2 border border-slate-300">N. Ordine</th>
                    <th className="p-2 border border-slate-300">Data</th>
                    <th className="p-2 border border-slate-300">CIG</th>
                    <th className="p-2 border border-slate-300">Fornitore</th>
                    <th className="p-2 border border-slate-300">Capitolo</th>
                    <th className="p-2 border border-slate-300">Stato / DDT</th>
                    <th className="p-2 border border-slate-300 text-right">Imponibile</th>
                    <th className="p-2 border border-slate-300 text-right">Totale c/IVA</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((o) => (
                    <tr key={o.id} className="border-b border-slate-200">
                      <td className="p-2 border border-slate-300 font-mono font-bold">{o.orderNumber}</td>
                      <td className="p-2 border border-slate-300">{o.orderDate}</td>
                      <td className="p-2 border border-slate-300 font-mono">{o.cigCode}</td>
                      <td className="p-2 border border-slate-300 font-semibold">{o.supplierName}</td>
                      <td className="p-2 border border-slate-300">{o.financialChapter}</td>
                      <td className="p-2 border border-slate-300">
                        {o.status === 'consegnato_caricato'
                          ? `Consegnato${o.ddtNumber ? ` (DDT ${o.ddtNumber})` : ''}`
                          : o.status === 'in_spedizione'
                          ? 'In spedizione'
                          : 'Trasmesso'}
                        {o.archived ? ' • Archiviato' : ''}
                      </td>
                      <td className="p-2 border border-slate-300 text-right font-mono">€ {o.subtotal.toFixed(2)}</td>
                      <td className="p-2 border border-slate-300 text-right font-mono font-bold">€ {o.totalAmount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
