import React, { useMemo, useState } from 'react';
import { Download, Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useGlobalTrade } from '../../context/GlobalTradeContext';
import type {
  CurrencyCode,
  ImportOrder,
  ImportOrderStatus,
  PaymentSettlementStatus,
  TradePartner,
} from '../../types/trade';
import { convertToINR, formatCurrency, formatNumber, exportToCSV } from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { ModalDialog } from '../ui/ModalDialog';
import { ConfirmModal } from '../ui/ConfirmModal';

const IMPORT_STATUSES: ImportOrderStatus[] = [
  'Ordered',
  'Supplier Dispatched',
  'At Indian Port',
  'Customs Clearance',
  'Cleared & Received',
  'Cancelled',
];
const PAYMENT_STATUSES: PaymentSettlementStatus[] = ['Unpaid', 'Partial', 'Paid'];
const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'AED', 'INR'];

export const ImportsModule: React.FC = () => {
  const {
    state,
    addImportOrder,
    updateImportOrder,
    deleteImportOrder,
    addPartner,
    updatePartner,
    deletePartner,
    notify,
  } = useGlobalTrade();

  const [tab, setTab] = useState<'orders' | 'suppliers'>('orders');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [countryFilter, setCountryFilter] = useState('All');

  const suppliers = useMemo(
    () => state.partners.filter((p) => p.type === 'supplier'),
    [state.partners]
  );

  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<ImportOrder | null>(null);
  const [orderError, setOrderError] = useState('');
  const [deleteOrderTarget, setDeleteOrderTarget] = useState<ImportOrder | null>(null);
  const [orderForm, setOrderForm] = useState<Omit<ImportOrder, 'id'>>({
    poNumber: '',
    supplierId: '',
    supplierName: '',
    productName: '',
    hsCode: '',
    quantity: 10,
    unit: 'Units',
    supplierCountry: 'Germany',
    currency: 'EUR',
    purchaseValue: 25000,
    estimatedImportCosts: 4500,
    status: 'Ordered',
    paymentStatus: 'Unpaid',
    orderDate: '2026-12-01',
  });

  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<TradePartner | null>(null);
  const [supplierError, setSupplierError] = useState('');
  const [deleteSupplierTarget, setDeleteSupplierTarget] = useState<TradePartner | null>(null);
  const [supplierForm, setSupplierForm] = useState<Omit<TradePartner, 'id'>>({
    type: 'supplier',
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    country: 'Germany',
    city: '',
    primaryPort: '',
    category: '',
  });

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.importOrders.filter((o) => {
      const okStatus = statusFilter === 'All' || o.status === statusFilter;
      const okCountry = countryFilter === 'All' || o.supplierCountry === countryFilter;
      const okQuery =
        !q ||
        o.poNumber.toLowerCase().includes(q) ||
        o.supplierName.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q) ||
        o.hsCode.toLowerCase().includes(q);
      return okStatus && okCountry && okQuery;
    });
  }, [state.importOrders, search, statusFilter, countryFilter]);

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter((s) => {
      const okCountry = countryFilter === 'All' || s.country === countryFilter;
      const okQuery =
        !q ||
        s.companyName.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q);
      return okCountry && okQuery;
    });
  }, [suppliers, search, countryFilter]);

  const openNewOrder = () => {
    const defaultSup = suppliers[0];
    const nextPo = `IMP-2026-${209 + state.importOrders.length}`;
    setEditingOrder(null);
    setOrderForm({
      poNumber: nextPo,
      supplierId: defaultSup?.id ?? '',
      supplierName: defaultSup?.companyName ?? '',
      productName: '',
      hsCode: '',
      quantity: 10,
      unit: 'Units',
      supplierCountry: defaultSup?.country ?? 'Germany',
      currency: 'USD',
      purchaseValue: 20000,
      estimatedImportCosts: 3600,
      status: 'Ordered',
      paymentStatus: 'Unpaid',
      orderDate: '2026-12-01',
    });
    setOrderError('');
    setOrderModalOpen(true);
  };

  const openEditOrder = (order: ImportOrder) => {
    setEditingOrder(order);
    const { id: _id, ...rest } = order;
    setOrderForm(rest);
    setOrderError('');
    setOrderModalOpen(true);
  };

  const handleSaveOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderForm.poNumber.trim() || !orderForm.supplierName.trim() || !orderForm.productName.trim()) {
      setOrderError('PO number, supplier, and product details are required.');
      return;
    }
    if (orderForm.quantity <= 0 || orderForm.purchaseValue <= 0 || orderForm.estimatedImportCosts < 0) {
      setOrderError('Quantity and purchase value must be positive; import costs cannot be negative.');
      return;
    }
    if (editingOrder) {
      updateImportOrder({ ...orderForm, id: editingOrder.id });
      notify(`Updated import PO ${orderForm.poNumber}.`);
    } else {
      addImportOrder(orderForm);
      notify(`Created import PO ${orderForm.poNumber}.`);
    }
    setOrderModalOpen(false);
  };

  const openNewSupplier = () => {
    setEditingSupplier(null);
    setSupplierForm({
      type: 'supplier',
      companyName: '',
      contactPerson: '',
      email: '',
      phone: '',
      country: state.countries[0]?.name ?? 'Germany',
      city: '',
      primaryPort: '',
      category: '',
    });
    setSupplierError('');
    setSupplierModalOpen(true);
  };

  const openEditSupplier = (supplier: TradePartner) => {
    setEditingSupplier(supplier);
    const { id: _id, ...rest } = supplier;
    setSupplierForm(rest);
    setSupplierError('');
    setSupplierModalOpen(true);
  };

  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierForm.companyName.trim() || !supplierForm.contactPerson.trim() || !supplierForm.email.trim()) {
      setSupplierError('Company name, contact person, and email are required.');
      return;
    }
    if (editingSupplier) {
      updatePartner({ ...supplierForm, id: editingSupplier.id, type: 'supplier' });
      notify(`Updated supplier ${supplierForm.companyName}.`);
    } else {
      addPartner({ ...supplierForm, type: 'supplier' });
      notify(`Registered foreign supplier ${supplierForm.companyName}.`);
    }
    setSupplierModalOpen(false);
  };

  const handleExportCSV = () => {
    if (tab === 'orders') {
      exportToCSV(
        'globaltrade360-import-orders.csv',
        [
          'PO Number',
          'Order Date',
          'Supplier',
          'Supplier Country',
          'Product',
          'HS Code',
          'Qty',
          'Unit',
          'Currency',
          'Purchase Value',
          'Estimated Import Costs',
          'Total Landed Cost',
          'INR Landed Cost (Illustrative)',
          'Import Status',
          'Payment Status',
        ],
        filteredOrders.map((o) => {
          const total = o.purchaseValue + o.estimatedImportCosts;
          return [
            o.poNumber,
            o.orderDate,
            o.supplierName,
            o.supplierCountry,
            o.productName,
            o.hsCode,
            o.quantity,
            o.unit,
            o.currency,
            o.purchaseValue,
            o.estimatedImportCosts,
            total,
            Math.round(convertToINR(total, o.currency, state.exchangeRates)),
            o.status,
            o.paymentStatus,
          ];
        })
      );
      notify('Import purchase orders exported to CSV.');
    } else {
      exportToCSV(
        'globaltrade360-foreign-suppliers.csv',
        ['Company', 'Contact Person', 'Email', 'Phone', 'Country', 'City', 'Port', 'Supply Category'],
        filteredSuppliers.map((s) => [
          s.companyName,
          s.contactPerson,
          s.email,
          s.phone,
          s.country,
          s.city,
          s.primaryPort,
          s.category,
        ])
      );
      notify('Foreign suppliers exported to CSV.');
    }
  };

  const countryOptions = Array.from(
    new Set([
      ...state.countries.map((c) => c.name),
      ...state.importOrders.map((o) => o.supplierCountry),
    ])
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Import Management</h1>
          <p className="text-sm text-slate-600 mt-1">
            Register foreign suppliers, manage import purchase orders, and track estimated landed customs costs.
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
            onClick={tab === 'orders' ? openNewOrder : openNewSupplier}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {tab === 'orders' ? 'New Purchase Order' : 'Register Supplier'}
          </button>
        </div>
      </div>

      {/* Tabs + Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md self-start">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
              tab === 'orders'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Purchase Orders ({state.importOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('suppliers')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
              tab === 'suppliers'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Foreign Suppliers ({suppliers.length})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 lg:justify-end">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tab === 'orders' ? 'Search PO #, supplier, product...' : 'Search supplier...'}
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
            />
          </div>
          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
          >
            <option value="All">All Countries</option>
            {countryOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {tab === 'orders' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
            >
              <option value="All">All Statuses</option>
              {IMPORT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Table */}
      {tab === 'orders' ? (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0B1F3A] text-white text-xs font-medium">
                  <th className="py-3 px-4">PO #</th>
                  <th className="py-3 px-4">Supplier & Origin</th>
                  <th className="py-3 px-4">Imported Product</th>
                  <th className="py-3 px-4 text-right">Qty</th>
                  <th className="py-3 px-4 text-right">Purchase Value</th>
                  <th className="py-3 px-4 text-right">Est. Import Costs</th>
                  <th className="py-3 px-4 text-right">Landed Cost</th>
                  <th className="py-3 px-4">Import Status</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-slate-500">
                      No import purchase orders match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => {
                    const total = order.purchaseValue + order.estimatedImportCosts;
                    const inrValue = convertToINR(total, order.currency, state.exchangeRates);
                    return (
                      <tr key={order.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4">
                          <div className="font-mono text-xs font-semibold text-slate-900">
                            {order.poNumber}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {order.orderDate}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{order.supplierName}</div>
                          <div className="text-xs text-slate-500">{order.supplierCountry}</div>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="text-slate-800 truncate">{order.productName}</div>
                          <div className="font-mono text-[11px] text-slate-500">
                            HS {order.hsCode || 'N/A'}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                          {formatNumber(order.quantity)} {order.unit}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                          {formatCurrency(order.purchaseValue, order.currency)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                          {formatCurrency(order.estimatedImportCosts, order.currency)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="font-mono tabular-nums font-semibold text-slate-900">
                            {formatCurrency(total, order.currency)}
                          </div>
                          <div className="font-mono tabular-nums text-[11px] text-slate-500">
                            {formatCurrency(inrValue, 'INR', true)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            aria-label={`Update status for ${order.poNumber}`}
                            value={order.status}
                            onChange={(e) => {
                              updateImportOrder({
                                ...order,
                                status: e.target.value as ImportOrderStatus,
                              });
                              notify(`Import PO ${order.poNumber} status updated to ${e.target.value}.`);
                            }}
                            className="text-xs border border-slate-300 rounded px-2 py-1 bg-white text-slate-800 focus:outline-none focus:border-teal-600"
                          >
                            {IMPORT_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge label={order.paymentStatus} />
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditOrder(order)}
                              aria-label={`Edit ${order.poNumber}`}
                              className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteOrderTarget(order)}
                              aria-label={`Delete ${order.poNumber}`}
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
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0B1F3A] text-white text-xs font-medium">
                  <th className="py-3 px-4">Supplier Company</th>
                  <th className="py-3 px-4">Contact Person</th>
                  <th className="py-3 px-4">Country & Port</th>
                  <th className="py-3 px-4">Supply Category</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredSuppliers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      No foreign suppliers match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredSuppliers.map((sup) => (
                    <tr key={sup.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-semibold text-slate-900">{sup.companyName}</td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800">{sup.contactPerson}</div>
                        <div className="text-xs text-slate-500">
                          {sup.email} · {sup.phone}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800">{sup.country}</div>
                        <div className="text-xs text-slate-500">
                          {sup.city} · {sup.primaryPort}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">{sup.category}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditSupplier(sup)}
                            aria-label={`Edit ${sup.companyName}`}
                            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteSupplierTarget(sup)}
                            aria-label={`Delete ${sup.companyName}`}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Import PO Modal */}
      <ModalDialog
        open={orderModalOpen}
        title={editingOrder ? `Edit Import PO ${editingOrder.poNumber}` : 'Create Import Purchase Order'}
        subtitle="Record supplier procurement value, estimated freight/duty costs, and customs stage."
        onClose={() => setOrderModalOpen(false)}
      >
        <form onSubmit={handleSaveOrder} className="space-y-4">
          {orderError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
              {orderError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">PO Number *</label>
              <input
                type="text"
                value={orderForm.poNumber}
                onChange={(e) => setOrderForm({ ...orderForm, poNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Order Date</label>
              <input
                type="date"
                value={orderForm.orderDate}
                onChange={(e) => setOrderForm({ ...orderForm, orderDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Supplier Country</label>
              <select
                value={orderForm.supplierCountry}
                onChange={(e) => setOrderForm({ ...orderForm, supplierCountry: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {countryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Foreign Supplier *</label>
            <select
              value={orderForm.supplierId}
              onChange={(e) => {
                const selected = suppliers.find((s) => s.id === e.target.value);
                setOrderForm({
                  ...orderForm,
                  supplierId: e.target.value,
                  supplierName: selected ? selected.companyName : orderForm.supplierName,
                  supplierCountry: selected ? selected.country : orderForm.supplierCountry,
                });
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
            >
              <option value="">-- Select registered supplier --</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.companyName} ({s.country})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Imported Product *</label>
              <input
                type="text"
                value={orderForm.productName}
                onChange={(e) => setOrderForm({ ...orderForm, productName: e.target.value })}
                placeholder="e.g., High-Precision Optical Metrology Sensors"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">HS Code</label>
              <input
                type="text"
                value={orderForm.hsCode}
                onChange={(e) => setOrderForm({ ...orderForm, hsCode: e.target.value })}
                placeholder="9031.49"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Quantity *</label>
              <input
                type="number"
                min={0.1}
                step="any"
                value={orderForm.quantity}
                onChange={(e) => setOrderForm({ ...orderForm, quantity: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
              <input
                type="text"
                value={orderForm.unit}
                onChange={(e) => setOrderForm({ ...orderForm, unit: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Currency</label>
              <select
                value={orderForm.currency}
                onChange={(e) => setOrderForm({ ...orderForm, currency: e.target.value as CurrencyCode })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Purchase Value *</label>
              <input
                type="number"
                min={1}
                step="any"
                value={orderForm.purchaseValue}
                onChange={(e) => setOrderForm({ ...orderForm, purchaseValue: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Est. Import Costs (Duty/Freight)
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={orderForm.estimatedImportCosts}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, estimatedImportCosts: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Import Status</label>
              <select
                value={orderForm.status}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, status: e.target.value as ImportOrderStatus })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {IMPORT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Status</label>
              <select
                value={orderForm.paymentStatus}
                onChange={(e) =>
                  setOrderForm({
                    ...orderForm,
                    paymentStatus: e.target.value as PaymentSettlementStatus,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {PAYMENT_STATUSES.map((ps) => (
                  <option key={ps} value={ps}>
                    {ps}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded flex items-center justify-between text-xs">
            <span className="text-slate-600">Estimated Total Landed Expenditure:</span>
            <span className="font-mono font-semibold text-slate-900">
              {formatCurrency(
                orderForm.purchaseValue + orderForm.estimatedImportCosts,
                orderForm.currency
              )}{' '}
              (
              {formatCurrency(
                convertToINR(
                  orderForm.purchaseValue + orderForm.estimatedImportCosts,
                  orderForm.currency,
                  state.exchangeRates
                ),
                'INR'
              )}
              )
            </span>
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setOrderModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800"
            >
              {editingOrder ? 'Save Changes' : 'Create Purchase Order'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Supplier Modal */}
      <ModalDialog
        open={supplierModalOpen}
        title={
          editingSupplier
            ? `Edit Supplier: ${editingSupplier.companyName}`
            : 'Register Foreign Supplier'
        }
        subtitle="Add overseas vendor contact and port details for import procurement."
        onClose={() => setSupplierModalOpen(false)}
      >
        <form onSubmit={handleSaveSupplier} className="space-y-4">
          {supplierError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
              {supplierError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company Name *</label>
              <input
                type="text"
                value={supplierForm.companyName}
                onChange={(e) => setSupplierForm({ ...supplierForm, companyName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Contact Person *</label>
              <input
                type="text"
                value={supplierForm.contactPerson}
                onChange={(e) =>
                  setSupplierForm({ ...supplierForm, contactPerson: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                value={supplierForm.email}
                onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={supplierForm.phone}
                onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Country</label>
              <select
                value={supplierForm.country}
                onChange={(e) => setSupplierForm({ ...supplierForm, country: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {countryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={supplierForm.city}
                onChange={(e) => setSupplierForm({ ...supplierForm, city: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Origin Port</label>
              <input
                type="text"
                value={supplierForm.primaryPort}
                onChange={(e) => setSupplierForm({ ...supplierForm, primaryPort: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Supply Category</label>
            <input
              type="text"
              value={supplierForm.category}
              onChange={(e) => setSupplierForm({ ...supplierForm, category: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
            />
          </div>
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setSupplierModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800"
            >
              {editingSupplier ? 'Save Changes' : 'Register Supplier'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleteOrderTarget)}
        title="Delete Import Purchase Order"
        message={`Delete import PO ${deleteOrderTarget?.poNumber ?? ''}? Expenditure dashboards and reports will recalculate immediately.`}
        onConfirm={() => {
          if (deleteOrderTarget) {
            deleteImportOrder(deleteOrderTarget.id);
            notify(`Deleted import PO ${deleteOrderTarget.poNumber}.`);
            setDeleteOrderTarget(null);
          }
        }}
        onCancel={() => setDeleteOrderTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteSupplierTarget)}
        title="Delete Foreign Supplier"
        message={`Remove ${deleteSupplierTarget?.companyName ?? ''} from the foreign supplier directory?`}
        onConfirm={() => {
          if (deleteSupplierTarget) {
            deletePartner(deleteSupplierTarget.id);
            notify(`Removed supplier ${deleteSupplierTarget.companyName}.`);
            setDeleteSupplierTarget(null);
          }
        }}
        onCancel={() => setDeleteSupplierTarget(null)}
      />
    </div>
  );
};
