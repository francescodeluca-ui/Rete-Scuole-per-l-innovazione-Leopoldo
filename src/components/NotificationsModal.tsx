import React from 'react';
import { AppNotification, UserRole } from '../types';
import { 
  Bell, 
  AlertTriangle, 
  CheckCircle, 
  ShoppingCart, 
  Package, 
  Info, 
  CheckCheck,
  ArrowRight,
  X 
} from 'lucide-react';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  currentRole: UserRole;
  highlightedUnreadIds?: string[];
  onMarkOneAsRead?: (id: string) => void;
  onMarkAllAsRead: () => void;
  onClearNotifications?: () => void;
  onNavigateToItem?: (itemId: string) => void;
  onNavigateToRequest?: (requestId: string) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  notifications,
  currentRole,
  highlightedUnreadIds = [],
  onMarkOneAsRead,
  onMarkAllAsRead,
  onClearNotifications,
  onNavigateToItem,
  onNavigateToRequest
}) => {
  if (!isOpen) return null;

  // Filter notifications relevant for current role (and hide financial/purchasing details from referente)
  const relevantNotifications = notifications.filter(n => {
    if (!n.targetRoles.includes(currentRole)) return false;
    if (currentRole === 'referente') {
      const txt = `${n.title} ${n.message}`;
      if (/€|CIG:|capitolo|Valorizzata|Quantificata|Imponibile/i.test(txt)) {
        return false;
      }
    }
    return true;
  });

  const highlightedSet = new Set(highlightedUnreadIds);
  const unreadCount = relevantNotifications.filter(n => !n.isRead).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-blue-50/70 text-slate-900">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Centro Notifiche Sistema</h3>
              <p className="text-xs text-slate-600 font-medium">
                Avvisi automatici di magazzino, scorte e approvazioni
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white/80 transition-colors cursor-pointer"
            aria-label="Chiudi notifiche"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action bar */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs sm:text-sm">
          <span className="text-slate-700 font-semibold">
            {unreadCount > 0 ? (
              <strong className="text-blue-700">{unreadCount} non lette</strong>
            ) : (
              <span className="text-emerald-700 font-bold">Tutte le notifiche sono state lette</span>
            )}
          </span>
          <div className="flex items-center space-x-3">
            {unreadCount > 0 && (
              <button
                onClick={onMarkAllAsRead}
                className="text-blue-700 hover:text-blue-900 font-extrabold flex items-center space-x-1 cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" />
                <span>Segna come lette</span>
              </button>
            )}
            {notifications.length > 0 && onClearNotifications && (
              <button
                onClick={onClearNotifications}
                className="text-rose-700 hover:text-rose-900 font-extrabold flex items-center space-x-1 cursor-pointer"
                title="Azzera tutte le notifiche del sistema"
              >
                <span>Azzera Notifiche</span>
              </button>
            )}
          </div>
        </div>

        {/* Notification List */}
        <div className="overflow-y-auto divide-y divide-slate-200 p-3 space-y-1">
          {relevantNotifications.length === 0 ? (
            <div className="p-10 text-center text-sm font-medium text-slate-500">
              Nessuna notifica presente per il tuo profilo.
            </div>
          ) : (
            relevantNotifications.map((n) => {
              const isHighlightedNew = !n.isRead || highlightedSet.has(n.id);
              return (
                <div
                  key={n.id}
                  onClick={() => {
                    if (!n.isRead && onMarkOneAsRead) {
                      onMarkOneAsRead(n.id);
                    }
                  }}
                  className={`p-3.5 rounded-xl transition-colors text-xs sm:text-sm space-y-1.5 ${
                    isHighlightedNew ? 'bg-blue-50/70 border border-blue-200' : 'hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      {n.type === 'sottoscorta' && <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
                      {n.type === 'approvazione' && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                      {n.type === 'ordine' && <ShoppingCart className="w-4 h-4 text-blue-600 shrink-0" />}
                      {n.type === 'consegna' && <Package className="w-4 h-4 text-emerald-600 shrink-0" />}
                      {n.type === 'info' && <Info className="w-4 h-4 text-blue-600 shrink-0" />}
                      <span className={`font-extrabold ${isHighlightedNew ? 'text-blue-900' : 'text-slate-900'}`}>
                        {n.title}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 font-mono shrink-0">{n.timestamp}</span>
                  </div>

                  <p className="text-slate-700 text-xs sm:text-sm pl-6 leading-relaxed">
                    {n.message}
                  </p>

                  {n.relatedRequestId && onNavigateToRequest && (
                    <div className="pl-6 pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onMarkOneAsRead) onMarkOneAsRead(n.id);
                          onNavigateToRequest(n.relatedRequestId!);
                        }}
                        className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        <span>Apri e Gestisci Richiesta</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {n.relatedItemId && onNavigateToItem && (
                    <div className="pl-6 pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onMarkOneAsRead) onMarkOneAsRead(n.id);
                          onNavigateToItem(n.relatedItemId!);
                        }}
                        className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-white bg-rose-600 hover:bg-rose-700 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        <span>Vedi Articolo in Inventario</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
