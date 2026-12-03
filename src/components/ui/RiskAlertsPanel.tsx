import React, { useState } from 'react';
import { AlertTriangle, Bell, FileClock, ArrowUpRight, X, RotateCcw, CheckCircle2 } from 'lucide-react';
import { useGlobalTrade } from '../../context/GlobalTradeContext';
import { StatusBadge } from './StatusBadge';

export const RiskAlertsPanel: React.FC = () => {
  const { riskAlerts, dismissAlert, restoreDismissedAlerts, setActiveModule, notify } =
    useGlobalTrade();
  const [filter, setFilter] = useState<'all' | 'shipments' | 'documents'>('all');

  const showShipments = filter === 'all' || filter === 'shipments';
  const showDocuments = filter === 'all' || filter === 'documents';

  const visibleCount =
    (showShipments ? riskAlerts.atRiskShipments.length : 0) +
    (showDocuments ? riskAlerts.stalePendingDocuments.length : 0);

  return (
    <section
      aria-label="Risk Alert Notifications"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      {/* Header Row */}
      <div className="px-6 py-4 bg-[#0B1F3A] text-white flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded bg-amber-500/20 border border-amber-400/30 text-amber-300 shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-semibold tracking-tight">
                Risk Alert Notification Center
              </h2>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-400/30 tabular-nums">
                {riskAlerts.activeAlertCount} Active
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Flags non-delivered shipments due within 3 days as At Risk and highlights Pending documents open more than 7 days.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {riskAlerts.dismissedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                restoreDismissedAlerts();
                notify('Dismissed risk alerts restored.', 'info');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-200 bg-white/10 hover:bg-white/15 border border-white/15 rounded transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Dismissed ({riskAlerts.dismissedCount})
            </button>
          )}
          <div className="flex items-center gap-1 p-1 bg-white/10 rounded">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                filter === 'all' ? 'bg-white text-slate-900' : 'text-slate-200 hover:text-white'
              }`}
            >
              All ({riskAlerts.activeAlertCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('shipments')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                filter === 'shipments'
                  ? 'bg-white text-slate-900'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              At Risk Shipments ({riskAlerts.atRiskShipments.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('documents')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                filter === 'documents'
                  ? 'bg-white text-slate-900'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              Pending Docs &gt; 7d ({riskAlerts.stalePendingDocuments.length})
            </button>
          </div>
        </div>
      </div>

      {/* Alert Feed */}
      {visibleCount === 0 ? (
        <div className="px-6 py-6 flex items-center justify-between gap-4 text-sm text-slate-600">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              No active notifications in this filter. Shipments due within 3 days and Pending documents open over 7 days will appear here automatically.
            </span>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {showShipments &&
            riskAlerts.atRiskShipments.map(({ alertId, shipment, daysRemaining }) => (
              <div
                key={alertId}
                className="px-6 py-3.5 bg-amber-50/40 hover:bg-amber-50/70 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-1.5 rounded bg-amber-100 text-amber-800 border border-amber-200 shrink-0 mt-0.5">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-semibold text-slate-900">
                        {shipment.shipmentId}
                      </span>
                      <StatusBadge label="At Risk" />
                      <StatusBadge label={shipment.status} />
                      <span className="text-xs font-mono tabular-nums text-amber-900 font-medium">
                        {daysRemaining === 0
                          ? 'Expected today'
                          : daysRemaining === 1
                            ? 'Due in 1 day'
                            : `Due in ${daysRemaining} days`}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      Order <span className="font-mono text-slate-800">{shipment.orderNumber}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {shipment.originCountry} → {shipment.destinationCountry}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      Carrier: {shipment.carrierName}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      ETA <span className="font-mono tabular-nums">{shipment.expectedDeliveryDate}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <button
                    type="button"
                    onClick={() => setActiveModule('logistics')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-teal-800 bg-white border border-slate-300 rounded hover:border-teal-600 transition-colors whitespace-nowrap"
                  >
                    Review Shipment
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => dismissAlert(alertId)}
                    aria-label={`Dismiss alert for ${shipment.shipmentId}`}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

          {showDocuments &&
            riskAlerts.stalePendingDocuments.map(({ alertId, document, daysOpen }) => (
              <div
                key={alertId}
                className="px-6 py-3.5 bg-red-50/35 hover:bg-red-50/60 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-1.5 rounded bg-red-100 text-red-800 border border-red-200 shrink-0 mt-0.5">
                    <FileClock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-slate-900">
                        {document.documentType}
                      </span>
                      <StatusBadge label="Pending > 7d" />
                      <span className="font-mono text-xs font-semibold text-red-800 tabular-nums">
                        Open {daysOpen} days
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      Order <span className="font-mono text-slate-800">{document.orderNumber}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      Ref <span className="font-mono text-slate-800">{document.referenceNumber}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {document.country}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      Issued <span className="font-mono tabular-nums">{document.issueDate}</span>
                      {document.notes && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="text-slate-500">{document.notes}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <button
                    type="button"
                    onClick={() => setActiveModule('compliance')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-teal-800 bg-white border border-slate-300 rounded hover:border-teal-600 transition-colors whitespace-nowrap"
                  >
                    Resolve Document
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => dismissAlert(alertId)}
                    aria-label={`Dismiss alert for ${document.referenceNumber}`}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}
    </section>
  );
};
