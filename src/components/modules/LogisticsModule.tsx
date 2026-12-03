import React, { useMemo, useState } from 'react';
import { Download, Plus, Pencil, Trash2, Search, AlertCircle } from 'lucide-react';
import { useGlobalTrade } from '../../context/GlobalTradeContext';
import type { Shipment, ShipmentStage, ShippingMethod } from '../../types/trade';
import {
  exportToCSV,
  getShipmentDaysRemaining,
  isShipmentAtRisk,
  isShipmentDelayed,
} from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { ModalDialog } from '../ui/ModalDialog';
import { ConfirmModal } from '../ui/ConfirmModal';

const SHIPMENT_STAGES: ShipmentStage[] = [
  'Order Confirmed',
  'Processing',
  'Customs Clearance',
  'Dispatched',
  'In Transit',
  'Delivered',
];

const SHIPPING_METHODS: ShippingMethod[] = [
  'Sea Freight (FCL)',
  'Sea Freight (LCL)',
  'Air Freight',
  'Multimodal',
];

export const LogisticsModule: React.FC = () => {
  const { state, addShipment, updateShipment, deleteShipment, notify } = useGlobalTrade();

  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('All');
  const [directionFilter, setDirectionFilter] = useState<string>('All');
  const [atRiskOnly, setAtRiskOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Shipment | null>(null);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Shipment | null>(null);

  const [form, setForm] = useState<Omit<Shipment, 'id'>>({
    shipmentId: '',
    orderNumber: '',
    direction: 'Export',
    originCountry: 'India',
    destinationCountry: 'United Kingdom',
    shippingMethod: 'Sea Freight (FCL)',
    carrierName: '',
    containerNumber: '',
    dispatchDate: '2026-12-01',
    expectedDeliveryDate: '2026-12-22',
    actualDeliveryDate: '',
    status: 'Order Confirmed',
    delayReason: '',
  });

  const allOrders = useMemo(() => {
    return [
      ...state.exportOrders.map((o) => ({
        orderNumber: o.orderNumber,
        direction: 'Export' as const,
        originCountry: 'India',
        destinationCountry: o.destinationCountry,
      })),
      ...state.importOrders.map((o) => ({
        orderNumber: o.poNumber,
        direction: 'Import' as const,
        originCountry: o.supplierCountry,
        destinationCountry: 'India',
      })),
    ];
  }, [state.exportOrders, state.importOrders]);

  const filteredShipments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.shipments.filter((s) => {
      const okStage = stageFilter === 'All' || s.status === stageFilter;
      const okDir = directionFilter === 'All' || s.direction === directionFilter;
      const okRisk = !atRiskOnly || isShipmentAtRisk(s);
      const okQuery =
        !q ||
        s.shipmentId.toLowerCase().includes(q) ||
        s.orderNumber.toLowerCase().includes(q) ||
        s.carrierName.toLowerCase().includes(q) ||
        s.containerNumber.toLowerCase().includes(q) ||
        s.destinationCountry.toLowerCase().includes(q) ||
        s.originCountry.toLowerCase().includes(q);
      return okStage && okDir && okRisk && okQuery;
    });
  }, [state.shipments, search, stageFilter, directionFilter, atRiskOnly]);

  const openNew = () => {
    const firstOrder = allOrders[0];
    setEditing(null);
    setForm({
      shipmentId: `SHP-${7701 + state.shipments.length}`,
      orderNumber: firstOrder?.orderNumber ?? '',
      direction: firstOrder?.direction ?? 'Export',
      originCountry: firstOrder?.originCountry ?? 'India',
      destinationCountry: firstOrder?.destinationCountry ?? 'United Kingdom',
      shippingMethod: 'Sea Freight (FCL)',
      carrierName: 'Maersk Line',
      containerNumber: '',
      dispatchDate: '2026-12-01',
      expectedDeliveryDate: '2026-12-24',
      actualDeliveryDate: '',
      status: 'Order Confirmed',
      delayReason: '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (shp: Shipment) => {
    setEditing(shp);
    const { id: _id, ...rest } = shp;
    setForm({
      ...rest,
      actualDeliveryDate: rest.actualDeliveryDate ?? '',
      delayReason: rest.delayReason ?? '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !form.shipmentId.trim() ||
      !form.orderNumber.trim() ||
      !form.carrierName.trim() ||
      !form.containerNumber.trim()
    ) {
      setFormError('Shipment ID, order number, carrier name, and container/AWB number are required.');
      return;
    }
    if (form.expectedDeliveryDate && form.dispatchDate && form.expectedDeliveryDate < form.dispatchDate) {
      setFormError('Expected delivery date cannot be earlier than dispatch date.');
      return;
    }

    const payload: Omit<Shipment, 'id'> = {
      ...form,
      shipmentId: form.shipmentId.trim().toUpperCase(),
      actualDeliveryDate: form.actualDeliveryDate?.trim() || undefined,
      delayReason: form.delayReason?.trim() || undefined,
    };

    if (editing) {
      updateShipment({ ...payload, id: editing.id });
      notify(`Updated shipment ${payload.shipmentId}.`);
    } else {
      addShipment(payload);
      notify(`Created shipment ${payload.shipmentId}.`);
    }
    setModalOpen(false);
  };

  const handleExportCSV = () => {
    exportToCSV(
      'globaltrade360-shipments.csv',
      [
        'Shipment ID',
        'Order Number',
        'Direction',
        'Origin Country',
        'Destination Country',
        'Shipping Method',
        'Carrier Name',
        'Container / AWB',
        'Dispatch Date',
        'Expected Delivery Date',
        'Actual Delivery Date',
        'Status',
        'At Risk (<=3d)',
        'Delayed',
      ],
      filteredShipments.map((s) => [
        s.shipmentId,
        s.orderNumber,
        s.direction,
        s.originCountry,
        s.destinationCountry,
        s.shippingMethod,
        s.carrierName,
        s.containerNumber,
        s.dispatchDate,
        s.expectedDeliveryDate,
        s.actualDeliveryDate ?? '',
        s.status,
        isShipmentAtRisk(s) ? 'At Risk' : 'No',
        isShipmentDelayed(s) ? 'Yes' : 'No',
      ])
    );
    notify('Shipment logistics records exported to CSV.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Logistics & Shipment Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor sea and air freight consignments across all six customs and transit stages.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Shipment
          </button>
        </div>
      </div>

      {/* Interactive 6-Stage Pipeline Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {SHIPMENT_STAGES.map((stage, idx) => {
          const count = state.shipments.filter((s) => s.status === stage).length;
          const active = stageFilter === stage;
          return (
            <button
              key={stage}
              type="button"
              onClick={() => setStageFilter(active ? 'All' : stage)}
              className={`text-left p-3.5 rounded-lg border transition-all ${
                active
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-teal-600/60'
              }`}
            >
              <div
                className={`text-[11px] font-medium ${
                  active ? 'text-teal-300' : 'text-slate-500'
                }`}
              >
                0{idx + 1}. {stage}
              </div>
              <div className="mt-1.5 text-xl font-bold font-mono tabular-nums">{count}</div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shipment ID, order #, container, carrier, country..."
            className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
          />
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {['All', 'Export', 'Import'].map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => setDirectionFilter(dir)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                  directionFilter === dir
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {dir === 'All' ? 'All Directions' : dir}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setAtRiskOnly((v) => !v)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
              atRiskOnly
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            At Risk Only ({state.shipments.filter((s) => isShipmentAtRisk(s)).length})
          </button>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
          >
            <option value="All">All 6 Stages</option>
            {SHIPMENT_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Shipments Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0B1F3A] text-white text-xs font-medium">
                <th className="py-3 px-4">Shipment & Order</th>
                <th className="py-3 px-4">Origin → Destination</th>
                <th className="py-3 px-4">Carrier & Method</th>
                <th className="py-3 px-4">Container / AWB</th>
                <th className="py-3 px-4">Dispatch / ETA</th>
                <th className="py-3 px-4">Stage</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredShipments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No shipment records match your current filters.
                  </td>
                </tr>
              ) : (
                filteredShipments.map((shp) => {
                  const delayed = isShipmentDelayed(shp);
                  const atRisk = isShipmentAtRisk(shp);
                  const daysLeft = getShipmentDaysRemaining(shp);
                  return (
                    <tr
                      key={shp.id}
                      className={
                        atRisk ? 'bg-amber-50/45 hover:bg-amber-50/75' : 'hover:bg-slate-50/80'
                      }
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-900">
                            {shp.shipmentId}
                          </span>
                          <span className="text-[11px] text-slate-500">· {shp.direction}</span>
                        </div>
                        <div className="font-mono text-xs text-teal-800 mt-0.5">
                          {shp.orderNumber}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-800">
                        <span className="font-medium">{shp.originCountry}</span>
                        <span className="text-slate-400 mx-1.5">→</span>
                        <span className="font-medium">{shp.destinationCountry}</span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-900 font-medium text-xs">{shp.carrierName}</div>
                        <div className="text-[11px] text-slate-500">{shp.shippingMethod}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700">
                        {shp.containerNumber}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums">
                        <div className="text-slate-600">Out: {shp.dispatchDate}</div>
                        <div
                          className={
                            delayed
                              ? 'text-red-700 font-semibold'
                              : atRisk
                                ? 'text-amber-800 font-semibold'
                                : 'text-slate-900'
                          }
                        >
                          ETA: {shp.expectedDeliveryDate}
                        </div>
                        {delayed && (
                          <div className="inline-flex items-center gap-1 text-[11px] text-red-700 mt-0.5 font-sans">
                            <AlertCircle className="w-3 h-3" />
                            <span>Delayed</span>
                          </div>
                        )}
                        {atRisk && daysLeft !== null && (
                          <div className="inline-flex items-center gap-1 text-[11px] text-amber-800 mt-0.5 font-sans font-medium">
                            <AlertCircle className="w-3 h-3" />
                            <span>
                              {daysLeft === 0 ? 'Due today' : `Due in ${daysLeft}d`}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Update stage for ${shp.shipmentId}`}
                          value={shp.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as ShipmentStage;
                            updateShipment({
                              ...shp,
                              status: nextStatus,
                              actualDeliveryDate:
                                nextStatus === 'Delivered' && !shp.actualDeliveryDate
                                  ? '2026-12-01'
                                  : shp.actualDeliveryDate,
                            });
                            notify(`Shipment ${shp.shipmentId} moved to ${nextStatus}.`);
                          }}
                          className="text-xs border border-slate-300 rounded px-2 py-1 bg-white text-slate-800 focus:outline-none focus:border-teal-600"
                        >
                          {SHIPMENT_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                          <StatusBadge label={shp.status} />
                          {atRisk && <StatusBadge label="At Risk" />}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(shp)}
                            aria-label={`Edit ${shp.shipmentId}`}
                            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(shp)}
                            aria-label={`Delete ${shp.shipmentId}`}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {/* Add/Edit Modal */}
      <ModalDialog
        open={modalOpen}
        title={editing ? `Edit Shipment ${editing.shipmentId}` : 'Create International Shipment'}
        subtitle="Assign carrier, container/AWB number, transit dates, and customs stage."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Shipment ID *</label>
              <input
                type="text"
                value={form.shipmentId}
                onChange={(e) => setForm({ ...form, shipmentId: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Linked Order # *</label>
              <select
                value={form.orderNumber}
                onChange={(e) => {
                  const found = allOrders.find((o) => o.orderNumber === e.target.value);
                  setForm({
                    ...form,
                    orderNumber: e.target.value,
                    direction: found?.direction ?? form.direction,
                    originCountry: found?.originCountry ?? form.originCountry,
                    destinationCountry: found?.destinationCountry ?? form.destinationCountry,
                  });
                }}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                <option value="">-- Select Order --</option>
                {allOrders.map((o) => (
                  <option key={o.orderNumber} value={o.orderNumber}>
                    {o.orderNumber} ({o.direction})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Direction</label>
              <select
                value={form.direction}
                onChange={(e) =>
                  setForm({ ...form, direction: e.target.value as 'Export' | 'Import' })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                <option value="Export">Export</option>
                <option value="Import">Import</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Origin Country</label>
              <input
                type="text"
                value={form.originCountry}
                onChange={(e) => setForm({ ...form, originCountry: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Destination Country
              </label>
              <input
                type="text"
                value={form.destinationCountry}
                onChange={(e) => setForm({ ...form, destinationCountry: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Shipping Method</label>
              <select
                value={form.shippingMethod}
                onChange={(e) =>
                  setForm({ ...form, shippingMethod: e.target.value as ShippingMethod })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {SHIPPING_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Carrier Name *</label>
              <input
                type="text"
                value={form.carrierName}
                onChange={(e) => setForm({ ...form, carrierName: e.target.value })}
                placeholder="e.g., Maersk Line"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Container / AWB # *
              </label>
              <input
                type="text"
                value={form.containerNumber}
                onChange={(e) => setForm({ ...form, containerNumber: e.target.value })}
                placeholder="MAEU1234567"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Dispatch Date</label>
              <input
                type="date"
                value={form.dispatchDate}
                onChange={(e) => setForm({ ...form, dispatchDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Expected Delivery
              </label>
              <input
                type="date"
                value={form.expectedDeliveryDate}
                onChange={(e) => setForm({ ...form, expectedDeliveryDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Shipment Stage</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ShipmentStage })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {SHIPMENT_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Delay / Exception Notes (optional)
            </label>
            <input
              type="text"
              value={form.delayReason ?? ''}
              onChange={(e) => setForm({ ...form, delayReason: e.target.value })}
              placeholder="e.g., Port congestion or customs inspection hold"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800"
            >
              {editing ? 'Save Changes' : 'Create Shipment'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Shipment Record"
        message={`Remove shipment ${deleteTarget?.shipmentId ?? ''} (${deleteTarget?.orderNumber ?? ''}) from logistics tracking?`}
        onConfirm={() => {
          if (deleteTarget) {
            deleteShipment(deleteTarget.id);
            notify(`Deleted shipment ${deleteTarget.shipmentId}.`);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
