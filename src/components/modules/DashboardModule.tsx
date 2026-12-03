import React from 'react';
import {
  ArrowUpRight,
  Download,
  Globe2,
  PackageCheck,
  Ship,
  Clock,
  FileWarning,
  Wallet,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { useGlobalTrade } from '../../context/GlobalTradeContext';
import {
  formatCurrency,
  exportToCSV,
  isShipmentDelayed,
  isShipmentAtRisk,
  getShipmentDaysRemaining,
  isDocumentPendingOverdue,
  getDocumentOpenDays,
} from '../../utils/formatters';
import { GroupedBarChart, HorizontalDistributionChart } from '../ui/Charts';
import { StatusBadge } from '../ui/StatusBadge';
import { RiskAlertsPanel } from '../ui/RiskAlertsPanel';
import type { ModuleKey, ShipmentStage } from '../../types/trade';

export const DashboardModule: React.FC = () => {
  const { state, metrics, countryPerformance, riskAlerts, setActiveModule, notify } =
    useGlobalTrade();

  const kpiCards: Array<{
    title: string;
    value: string;
    subtext: string;
    icon: React.FC<{ className?: string }>;
    targetModule: ModuleKey;
    accent?: 'teal' | 'navy' | 'amber' | 'red';
  }> = [
    {
      title: 'Total International Orders',
      value: String(metrics.totalOrders),
      subtext: `${metrics.exportOrderCount} exports · ${metrics.importOrderCount} imports`,
      icon: PackageCheck,
      targetModule: 'exports',
      accent: 'navy',
    },
    {
      title: 'Total Export Revenue',
      value: formatCurrency(metrics.totalExportRevenueINR, 'INR', true),
      subtext: `${formatCurrency(metrics.totalExportRevenueINR, 'INR')} (illustrative FX)`,
      icon: TrendingUp,
      targetModule: 'exports',
      accent: 'teal',
    },
    {
      title: 'Total Import Expenditure',
      value: formatCurrency(metrics.totalImportExpenditureINR, 'INR', true),
      subtext: `Includes purchase + estimated landed costs`,
      icon: TrendingDown,
      targetModule: 'imports',
      accent: 'navy',
    },
    {
      title: 'Active Shipments',
      value: String(metrics.activeShipmentsCount),
      subtext: `${riskAlerts.atRiskShipments.length} at risk (≤3d) · ${metrics.delayedShipmentsCount} delayed`,
      icon: Ship,
      targetModule: 'logistics',
      accent: 'teal',
    },
    {
      title: 'Pending Shipments',
      value: String(metrics.pendingShipmentsCount),
      subtext: 'Confirmed or processing dispatch',
      icon: Clock,
      targetModule: 'logistics',
      accent: 'amber',
    },
    {
      title: 'Number of Countries',
      value: String(metrics.countryCount),
      subtext: 'Active target & sourcing markets',
      icon: Globe2,
      targetModule: 'countries',
      accent: 'navy',
    },
    {
      title: 'Pending Trade Documents',
      value: String(metrics.pendingDocumentsCount),
      subtext: 'Pending or missing compliance filings',
      icon: FileWarning,
      targetModule: 'compliance',
      accent: metrics.pendingDocumentsCount > 0 ? 'amber' : 'teal',
    },
    {
      title: 'Outstanding Payments',
      value: formatCurrency(metrics.outstandingPaymentsINR, 'INR', true),
      subtext: `Rec: ${formatCurrency(metrics.outstandingReceivablesINR, 'INR', true)} · Pay: ${formatCurrency(metrics.outstandingPayablesINR, 'INR', true)}`,
      icon: Wallet,
      targetModule: 'finance',
      accent: 'red',
    },
  ];

  const shipmentStages: ShipmentStage[] = [
    'Order Confirmed',
    'Processing',
    'Customs Clearance',
    'Dispatched',
    'In Transit',
    'Delivered',
  ];

  const stageToneMap: Record<ShipmentStage, 'slate' | 'navy' | 'amber' | 'teal' | 'emerald'> = {
    'Order Confirmed': 'slate',
    Processing: 'navy',
    'Customs Clearance': 'amber',
    Dispatched: 'teal',
    'In Transit': 'teal',
    Delivered: 'emerald',
  };

  const shipmentPipeline = shipmentStages.map((stage) => ({
    label: stage,
    count: state.shipments.filter((s) => s.status === stage).length,
    tone: stageToneMap[stage],
  }));

  const chartData = countryPerformance.slice(0, 6).map((c) => ({
    label: c.country,
    subLabel: c.isoCode,
    primaryValue: c.exportRevenueINR,
    secondaryValue: c.importSpendINR,
  }));

  const urgentDocs = state.documents
    .filter((d) => d.status === 'Missing' || d.status === 'Pending')
    .sort((a, b) => {
      const aOver = isDocumentPendingOverdue(a) ? 1 : 0;
      const bOver = isDocumentPendingOverdue(b) ? 1 : 0;
      if (aOver !== bOver) return bOver - aOver;
      return getDocumentOpenDays(b.issueDate) - getDocumentOpenDays(a.issueDate);
    })
    .slice(0, 6);

  const attentionShipments = state.shipments.filter(
    (s) => isShipmentAtRisk(s) || isShipmentDelayed(s)
  );

  const handleExportSnapshotCSV = () => {
    exportToCSV(
      'globaltrade360-dashboard-summary.csv',
      ['Metric', 'Value'],
      [
        ['Total International Orders', metrics.totalOrders],
        ['Export Orders', metrics.exportOrderCount],
        ['Import Orders', metrics.importOrderCount],
        ['Total Export Revenue (INR)', Math.round(metrics.totalExportRevenueINR)],
        ['Total Import Expenditure (INR)', Math.round(metrics.totalImportExpenditureINR)],
        ['Estimated Trade Balance (INR)', Math.round(metrics.estimatedProfitLossINR)],
        ['Active Shipments', metrics.activeShipmentsCount],
        ['Pending Shipments', metrics.pendingShipmentsCount],
        ['Number of Countries', metrics.countryCount],
        ['Pending Trade Documents', metrics.pendingDocumentsCount],
        ['Outstanding International Payments (INR)', Math.round(metrics.outstandingPaymentsINR)],
      ]
    );
    notify('Dashboard KPI snapshot exported to CSV.');
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Global Business Overview
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Real-time consolidated metrics across export orders, import procurement, logistics, and trade finance.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportSnapshotCSV}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export Summary CSV
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('exports')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
          >
            Manage Orders
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 8 Interactive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              type="button"
              onClick={() => setActiveModule(card.targetModule)}
              className="group text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-teal-600/60 hover:shadow-sm transition-all focus-visible:outline-2 focus-visible:outline-teal-600"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">{card.title}</span>
                <Icon className="w-4 h-4 text-slate-400 group-hover:text-teal-700 transition-colors shrink-0" />
              </div>
              <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                {card.value}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="truncate">{card.subtext}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-700 shrink-0" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Risk Alert Notification System */}
      <RiskAlertsPanel />

      {/* Main Analytics Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Export Revenue vs. Import Expenditure by Market
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Calculated dynamically in INR using illustrative exchange rates
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('reports')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              View Full Reports
            </button>
          </div>
          <GroupedBarChart
            data={chartData}
            primaryLabel="Export Revenue (INR)"
            secondaryLabel="Import Expenditure (INR)"
            height={250}
          />
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-5">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Shipment Pipeline</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {state.shipments.length} tracked international consignments
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('logistics')}
                className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
              >
                Track All
              </button>
            </div>
            <HorizontalDistributionChart items={shipmentPipeline} />
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Estimated Net Trade Surplus</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                metrics.estimatedProfitLossINR >= 0 ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {formatCurrency(metrics.estimatedProfitLossINR, 'INR', true)}
            </span>
          </div>
        </div>
      </div>

      {/* Operational Action Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending & Missing Documentation */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Documentation Action Queue
              </h2>
              <p className="text-xs text-slate-500">
                Missing or pending customs & banking instruments
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('compliance')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
            >
              Open Compliance
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-4">Order</th>
                  <th className="py-2.5 px-4">Document Type</th>
                  <th className="py-2.5 px-4">Country</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {urgentDocs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500 text-xs">
                      All recorded trade documents are submitted or verified.
                    </td>
                  </tr>
                ) : (
                  urgentDocs.map((doc) => {
                    const pendingOverdue = isDocumentPendingOverdue(doc);
                    const daysOpen = getDocumentOpenDays(doc.issueDate);
                    return (
                      <tr
                        key={doc.id}
                        className={
                          pendingOverdue
                            ? 'bg-amber-50/70 hover:bg-amber-50'
                            : 'hover:bg-slate-50/80'
                        }
                      >
                        <td className="py-2.5 px-4">
                          <div className="font-mono text-xs font-medium text-slate-900">
                            {doc.orderNumber}
                          </div>
                          {pendingOverdue && (
                            <div className="font-mono text-[11px] text-red-700 font-medium tabular-nums">
                              Open {daysOpen}d (&gt; 7d)
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">{doc.documentType}</td>
                        <td className="py-2.5 px-4 text-slate-600">{doc.country}</td>
                        <td className="py-2.5 px-4 text-right">
                          <StatusBadge label={pendingOverdue ? 'Pending > 7d' : doc.status} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* At-Risk & Delayed Shipments */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                At-Risk &amp; Delayed Shipments
              </h2>
              <p className="text-xs text-slate-500">
                Shipments due within 3 days (At Risk) or past expected delivery date
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('logistics')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
            >
              Open Logistics
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-4">Shipment</th>
                  <th className="py-2.5 px-4">Route</th>
                  <th className="py-2.5 px-4">ETA</th>
                  <th className="py-2.5 px-4 text-right">Flag / Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {attentionShipments.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500 text-xs">
                      No at-risk or delayed shipments detected.
                    </td>
                  </tr>
                ) : (
                  attentionShipments.slice(0, 6).map((shp) => {
                    const atRisk = isShipmentAtRisk(shp);
                    const daysLeft = getShipmentDaysRemaining(shp);
                    return (
                      <tr
                        key={shp.id}
                        className={
                          atRisk ? 'bg-amber-50/50 hover:bg-amber-50' : 'hover:bg-slate-50/80'
                        }
                      >
                        <td className="py-2.5 px-4">
                          <div className="font-mono text-xs font-semibold text-slate-900">
                            {shp.shipmentId}
                          </div>
                          <div className="text-xs text-slate-500">{shp.orderNumber}</div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 text-xs">
                          {shp.originCountry} → {shp.destinationCountry}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs tabular-nums">
                          <div className={atRisk ? 'text-amber-800 font-semibold' : 'text-red-700 font-semibold'}>
                            {shp.expectedDeliveryDate}
                          </div>
                          {atRisk && daysLeft !== null && (
                            <div className="text-[11px] text-amber-800">
                              {daysLeft === 0 ? 'Due today' : `In ${daysLeft}d`}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                            <StatusBadge label={atRisk ? 'At Risk' : 'Delayed'} />
                            <StatusBadge label={shp.status} />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
