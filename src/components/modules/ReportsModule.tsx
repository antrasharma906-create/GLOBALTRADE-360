import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useGlobalTrade } from '../../context/GlobalTradeContext';
import { formatCurrency, exportToCSV, isShipmentDelayed } from '../../utils/formatters';
import { GroupedBarChart, HorizontalDistributionChart } from '../ui/Charts';
import { StatusBadge } from '../ui/StatusBadge';
import type { ExportOrderStatus, ShipmentStage } from '../../types/trade';

export const ReportsModule: React.FC = () => {
  const { state, countryPerformance, notify } = useGlobalTrade();
  const [activeReport, setActiveReport] = useState<'country' | 'operations'>('country');

  // Report 1 calculations
  const totalExportRevINR = useMemo(
    () => countryPerformance.reduce((sum, r) => sum + r.exportRevenueINR, 0),
    [countryPerformance]
  );
  const totalExportProfitINR = useMemo(
    () => countryPerformance.reduce((sum, r) => sum + r.estimatedExportProfitINR, 0),
    [countryPerformance]
  );

  // Report 2 calculations
  const deliveredOrders = useMemo(
    () => state.exportOrders.filter((o) => o.status === 'Delivered'),
    [state.exportOrders]
  );
  const pendingExportOrders = useMemo(
    () =>
      state.exportOrders.filter(
        (o) =>
          o.status === 'Draft' ||
          o.status === 'Confirmed' ||
          o.status === 'In Production' ||
          o.status === 'Ready to Ship'
      ),
    [state.exportOrders]
  );
  const inTransitOrders = useMemo(
    () => state.exportOrders.filter((o) => o.status === 'Shipped'),
    [state.exportOrders]
  );
  const pendingImportOrders = useMemo(
    () =>
      state.importOrders.filter(
        (o) => o.status !== 'Cleared & Received' && o.status !== 'Cancelled'
      ),
    [state.importOrders]
  );

  const delayedShipments = useMemo(
    () => state.shipments.filter((s) => isShipmentDelayed(s)),
    [state.shipments]
  );

  const exportStatusCounts = useMemo(() => {
    const statuses: ExportOrderStatus[] = [
      'Draft',
      'Confirmed',
      'In Production',
      'Ready to Ship',
      'Shipped',
      'Delivered',
      'Cancelled',
    ];
    return statuses.map((st) => ({
      label: st,
      count: state.exportOrders.filter((o) => o.status === st).length,
      tone: (st === 'Delivered'
        ? 'emerald'
        : st === 'Shipped'
          ? 'teal'
          : st === 'Cancelled'
            ? 'red'
            : 'navy') as 'emerald' | 'teal' | 'red' | 'navy',
    }));
  }, [state.exportOrders]);

  const shipmentStageCounts = useMemo(() => {
    const stages: ShipmentStage[] = [
      'Order Confirmed',
      'Processing',
      'Customs Clearance',
      'Dispatched',
      'In Transit',
      'Delivered',
    ];
    return stages.map((st) => ({
      label: st,
      count: state.shipments.filter((s) => s.status === st).length,
      tone: (st === 'Delivered'
        ? 'emerald'
        : st === 'Customs Clearance'
          ? 'amber'
          : 'teal') as 'emerald' | 'amber' | 'teal',
    }));
  }, [state.shipments]);

  const handleExportReport1 = () => {
    exportToCSV(
      'globaltrade360-report-country-export-performance.csv',
      [
        'Country',
        'ISO Code',
        'Risk Level',
        'Export Order Count',
        'Export Revenue (INR)',
        'Estimated Profit (INR)',
        'Profit Margin (%)',
        'Annual Target (INR)',
      ],
      countryPerformance.map((row) => [
        row.country,
        row.isoCode,
        row.riskLevel,
        row.exportOrderCount,
        Math.round(row.exportRevenueINR),
        Math.round(row.estimatedExportProfitINR),
        row.profitMarginPct.toFixed(1),
        row.targetAnnualExportINR,
      ])
    );
    notify('Report 1 (Country-wise Export Performance) exported to CSV.');
  };

  const handleExportReport2 = () => {
    exportToCSV(
      'globaltrade360-report-order-shipment-performance.csv',
      [
        'Record Type',
        'Order / Shipment ID',
        'Linked Order',
        'Counterparty / Carrier',
        'Country / Route',
        'Expected Delivery',
        'Status',
        'Delay Flag',
      ],
      [
        ...state.exportOrders.map((o) => [
          'Export Order',
          o.orderNumber,
          o.orderNumber,
          o.buyerName,
          o.destinationCountry,
          o.orderDate,
          o.status,
          '-',
        ]),
        ...state.shipments.map((s) => [
          'Shipment',
          s.shipmentId,
          s.orderNumber,
          s.carrierName,
          `${s.originCountry} -> ${s.destinationCountry}`,
          s.expectedDeliveryDate,
          s.status,
          isShipmentDelayed(s) ? 'Delayed' : 'On Schedule',
        ]),
      ]
    );
    notify('Report 2 (Order & Shipment Performance) exported to CSV.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Reports & Analytics
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Dynamic analytical reports computed directly from live orders, shipments, and illustrative FX rates.
          </p>
        </div>
        <button
          type="button"
          onClick={activeReport === 'country' ? handleExportReport1 : handleExportReport2}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          Export Active Report CSV
        </button>
      </div>

      {/* Report Switcher */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveReport('country')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            activeReport === 'country'
              ? 'bg-[#0B1F3A] text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Report 1: Country-wise Export Performance
        </button>
        <button
          type="button"
          onClick={() => setActiveReport('operations')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            activeReport === 'operations'
              ? 'bg-[#0B1F3A] text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Report 2: International Order & Shipment Performance
        </button>
      </div>

      {activeReport === 'country' ? (
        <div className="space-y-6">
          {/* Summary KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Total Export Revenue</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {formatCurrency(totalExportRevINR, 'INR')}
              </div>
              <div className="mt-1 text-xs text-slate-500">Across {countryPerformance.length} markets</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Estimated Export Profitability</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
                {formatCurrency(totalExportProfitINR, 'INR')}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Avg margin:{' '}
                {totalExportRevINR > 0
                  ? ((totalExportProfitINR / totalExportRevINR) * 100).toFixed(1)
                  : '0.0'}
                %
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Top Revenue Market</div>
              <div className="mt-2 text-2xl font-bold text-[#0B1F3A]">
                {countryPerformance[0]?.country ?? '—'}
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-teal-800">
                {formatCurrency(countryPerformance[0]?.exportRevenueINR ?? 0, 'INR')}
              </div>
            </div>
          </div>

          {/* Chart */}
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Export Revenue vs. Estimated Profitability by Country
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Illustrative INR equivalents calculated from active export order values and cost ratios
            </p>
            <GroupedBarChart
              data={countryPerformance.map((c) => ({
                label: c.country,
                subLabel: c.isoCode,
                primaryValue: c.exportRevenueINR,
                secondaryValue: c.estimatedExportProfitINR,
              }))}
              primaryLabel="Export Revenue (INR)"
              secondaryLabel="Estimated Profit (INR)"
              height={260}
            />
          </div>

          {/* Country Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0B1F3A] text-white text-xs font-medium">
                    <th className="py-3 px-4">Country</th>
                    <th className="py-3 px-4">Risk Rating</th>
                    <th className="py-3 px-4 text-right">Order Count</th>
                    <th className="py-3 px-4 text-right">Export Revenue (INR)</th>
                    <th className="py-3 px-4 text-right">Estimated Profit (INR)</th>
                    <th className="py-3 px-4 text-right">Margin %</th>
                    <th className="py-3 px-4 text-right">Target Attainment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {countryPerformance.map((row) => {
                    const attainment =
                      row.targetAnnualExportINR > 0
                        ? Math.round((row.exportRevenueINR / row.targetAnnualExportINR) * 100)
                        : 0;
                    return (
                      <tr key={row.country} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {row.country}{' '}
                          <span className="font-mono text-xs font-normal text-slate-400">
                            {row.isoCode}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge label={row.riskLevel} />
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {row.exportOrderCount}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {formatCurrency(row.exportRevenueINR, 'INR')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                          {formatCurrency(row.estimatedExportProfitINR, 'INR')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {row.profitMarginPct.toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-teal-800">
                          {row.targetAnnualExportINR > 0 ? `${attainment}%` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Delivered Export Orders</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
                {deliveredOrders.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {inTransitOrders.length} currently shipped / in transit
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Pending Export Orders</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-700">
                {pendingExportOrders.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Draft, Confirmed, Production, or Ready
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Pending Import Orders</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0B1F3A]">
                {pendingImportOrders.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">Awaiting clearance / receipt</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Shipment Delays</div>
              <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-red-700">
                {delayedShipments.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Out of {state.shipments.length} tracked shipments
              </div>
            </div>
          </div>

          {/* Two Distribution Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-1">
                Export Order Status Distribution
              </h2>
              <p className="text-xs text-slate-500 mb-5">
                Live breakdown across {state.exportOrders.length} export orders
              </p>
              <HorizontalDistributionChart items={exportStatusCounts} />
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-1">
                Shipment Stage Breakdown
              </h2>
              <p className="text-xs text-slate-500 mb-5">
                Live stage telemetry across {state.shipments.length} international shipments
              </p>
              <HorizontalDistributionChart items={shipmentStageCounts} />
            </div>
          </div>

          {/* Delayed Shipments & Pending Orders Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Shipment Delay & Exception Detail
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Shipments exceeding expected delivery date or recorded with transit exceptions
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0B1F3A] text-white text-xs font-medium">
                    <th className="py-3 px-4">Shipment ID</th>
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Route</th>
                    <th className="py-3 px-4">Carrier</th>
                    <th className="py-3 px-4">Expected ETA</th>
                    <th className="py-3 px-4">Stage</th>
                    <th className="py-3 px-4">Delay / Exception Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {delayedShipments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        No shipment delays currently recorded.
                      </td>
                    </tr>
                  ) : (
                    delayedShipments.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900">
                          {s.shipmentId}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-teal-800">
                          {s.orderNumber}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-800">
                          {s.originCountry} → {s.destinationCountry}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700">{s.carrierName}</td>
                        <td className="py-3 px-4 font-mono text-xs tabular-nums text-red-700 font-semibold">
                          {s.expectedDeliveryDate}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge label={s.status} />
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {s.delayReason || 'Expected delivery date exceeded'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
