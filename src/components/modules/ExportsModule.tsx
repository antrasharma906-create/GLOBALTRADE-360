import React, { useMemo, useState } from 'react';
import { Download, Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useGlobalTrade } from '../../context/GlobalTradeContext';
import type {
  CurrencyCode,
  ExportOrder,
  ExportOrderStatus,
  Incoterm,
  PaymentSettlementStatus,
  PaymentTerms,
  TradePartner,
} from '../../types/trade';
import { convertToINR, formatCurrency, formatNumber, exportToCSV } from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { ModalDialog } from '../ui/ModalDialog';
import { ConfirmModal } from '../ui/ConfirmModal';

const INCOTERMS: Incoterm[] = ['FOB', 'CIF', 'CFR', 'EXW', 'DDP', 'DAP', 'FCA'];
const PAYMENT_TERMS: PaymentTerms[] = [
  'Letter of Credit (L/C)',
  'Telegraphic Transfer (T/T 30 Days)',
  'Telegraphic Transfer (T/T 60 Days)',
  'Advance Payment (100%)',
  'Documents Against Payment (D/P)',
];
const EXPORT_STATUSES: ExportOrderStatus[] = [
  'Draft',
  'Confirmed',
  'In Production',
  'Ready to Ship',
  'Shipped',
  'Delivered',
  'Cancelled',
];
const PAYMENT_STATUSES: PaymentSettlementStatus[] = ['Unpaid', 'Partial', 'Paid'];
const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'AED', 'INR'];

export const ExportsModule: React.FC = () => {
  const {
    state,
    addExportOrder,
    updateExportOrder,
    deleteExportOrder,
    addPartner,
    updatePartner,
    deletePartner,
    notify,
  } = useGlobalTrade();

  const [tab, setTab] = useState<'orders' | 'buyers'>('orders');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [countryFilter, setCountryFilter] = useState('All');

  // Order modal state
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<ExportOrder | null>(null);
  const [orderError, setOrderError] = useState('');
  const [deleteOrderTarget, setDeleteOrderTarget] = useState<ExportOrder | null>(null);

  const buyers = useMemo(
    () => state.partners.filter((p) => p.type === 'buyer'),
    [state.partners]
  );

  const [orderForm, setOrderForm] = useState<Omit<ExportOrder, 'id'>>({
    orderNumber: '',
    buyerId: '',
    buyerName: '',
    productName: '',
    hsCode: '',
    quantity: 100,
    unit: 'Units',
    unitPrice: 50,
    currency: 'USD',
    destinationCountry: 'United Kingdom',
    incoterm: 'FOB',
    paymentTerms: 'Letter of Credit (L/C)',
    status: 'Confirmed',
    paymentStatus: 'Unpaid',
    estimatedCostPct: 75,
    orderDate: '2026-12-01',
  });

  // Buyer modal state
  const [buyerModalOpen, setBuyerModalOpen] = useState(false);
  const [editingBuyer, setEditingBuyer] = useState<TradePartner | null>(null);
  const [buyerError, setBuyerError] = useState('');
  const [deleteBuyerTarget, setDeleteBuyerTarget] = useState<TradePartner | null>(null);
  const [buyerForm, setBuyerForm] = useState<Omit<TradePartner, 'id'>>({
    type: 'buyer',
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    country: 'United Kingdom',
    city: '',
    primaryPort: '',
    category: '',
  });

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.exportOrders.filter((o) => {
      const okStatus = statusFilter === 'All' || o.status === statusFilter;
      const okCountry = countryFilter === 'All' || o.destinationCountry === countryFilter;
      const okQuery =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q) ||
        o.hsCode.toLowerCase().includes(q);
      return okStatus && okCountry && okQuery;
    });
  }, [state.exportOrders, search, statusFilter, countryFilter]);

  const filteredBuyers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return buyers.filter((b) => {
      const okCountry = countryFilter === 'All' || b.country === countryFilter;
      const okQuery =
        !q ||
        b.companyName.toLowerCase().includes(q) ||
        b.contactPerson.toLowerCase().includes(q) ||
        b.country.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q);
      return okCountry && okQuery;
    });
  }, [buyers, search, countryFilter]);

  const openNewOrder = () => {
    const defaultBuyer = buyers[0];
    const nextNum = `EXP-2026-${115 + state.exportOrders.length}`;
    setEditingOrder(null);
    setOrderForm({
      orderNumber: nextNum,
      buyerId: defaultBuyer?.id ?? '',
      buyerName: defaultBuyer?.companyName ?? '',
      productName: '',
      hsCode: '',
      quantity: 100,
      unit: 'Units',
      unitPrice: 45,
      currency: 'USD',
      destinationCountry: defaultBuyer?.country ?? state.countries[0]?.name ?? 'United Kingdom',
      incoterm: 'FOB',
      paymentTerms: 'Letter of Credit (L/C)',
      status: 'Confirmed',
      paymentStatus: 'Unpaid',
      estimatedCostPct: 75,
      orderDate: '2026-12-01',
    });
    setOrderError('');
    setOrderModalOpen(true);
  };

  const openEditOrder = (order: ExportOrder) => {
    setEditingOrder(order);
    const { id: _id, ...rest } = order;
    setOrderForm(rest);
    setOrderError('');
    setOrderModalOpen(true);
  };

  const handleSaveOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderForm.orderNumber.trim() || !orderForm.productName.trim() || !orderForm.buyerName.trim()) {
      setOrderError('Order number, buyer, and product details are required.');
      return;
    }
    if (orderForm.quantity <= 0 || orderForm.unitPrice <= 0) {
      setOrderError('Quantity and unit price must be greater than zero.');
      return;
    }

    if (editingOrder) {
      updateExportOrder({ ...orderForm, id: editingOrder.id });
      notify(`Updated export order ${orderForm.orderNumber}.`);
    } else {
      addExportOrder(orderForm);
      notify(`Created export order ${orderForm.orderNumber}.`);
    }
    setOrderModalOpen(false);
  };

  const openNewBuyer = () => {
    setEditingBuyer(null);
    setBuyerForm({
      type: 'buyer',
      companyName: '',
      contactPerson: '',
      email: '',
      phone: '',
      country: state.countries[0]?.name ?? 'United Kingdom',
      city: '',
      primaryPort: '',
      category: '',
    });
    setBuyerError('');
    setBuyerModalOpen(true);
  };

  const openEditBuyer = (buyer: TradePartner) => {
    setEditingBuyer(buyer);
    const { id: _id, ...rest } = buyer;
    setBuyerForm(rest);
    setBuyerError('');
    setBuyerModalOpen(true);
  };

  const handleSaveBuyer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerForm.companyName.trim() || !buyerForm.contactPerson.trim() || !buyerForm.email.trim()) {
      setBuyerError('Company name, contact person, and email are required.');
      return;
    }
    if (editingBuyer) {
      updatePartner({ ...buyerForm, id: editingBuyer.id, type: 'buyer' });
      notify(`Updated buyer ${buyerForm.companyName}.`);
    } else {
      addPartner({ ...buyerForm, type: 'buyer' });
      notify(`Added international buyer ${buyerForm.companyName}.`);
    }
    setBuyerModalOpen(false);
  };

  const handleExportCSV = () => {
    if (tab === 'orders') {
      exportToCSV(
        'globaltrade360-export-orders.csv',
        [
          'Order Number',
          'Order Date',
          'Buyer',
          'Destination',
          'Product',
          'HS Code',
          'Qty',
          'Unit',
          'Unit Price',
          'Currency',
          'Order Value',
          'INR Value (Illustrative)',
          'Incoterm',
          'Payment Terms',
          'Order Status',
          'Payment Status',
        ],
        filteredOrders.map((o) => {
          const val = o.quantity * o.unitPrice;
          return [
            o.orderNumber,
            o.orderDate,
            o.buyerName,
            o.destinationCountry,
            o.productName,
            o.hsCode,
            o.quantity,
            o.unit,
            o.unitPrice,
            o.currency,
            val,
            Math.round(convertToINR(val, o.currency, state.exchangeRates)),
            o.incoterm,
            o.paymentTerms,
            o.status,
            o.paymentStatus,
          ];
        })
      );
      notify('Export orders exported to CSV.');
    } else {
      exportToCSV(
        'globaltrade360-international-buyers.csv',
        ['Company', 'Contact Person', 'Email', 'Phone', 'Country', 'City', 'Port', 'Category'],
        filteredBuyers.map((b) => [
          b.companyName,
          b.contactPerson,
          b.email,
          b.phone,
          b.country,
          b.city,
          b.primaryPort,
          b.category,
        ])
      );
      notify('International buyers exported to CSV.');
    }
  };

  const countryOptions = Array.from(
    new Set([
      ...state.countries.map((c) => c.name),
      ...state.exportOrders.map((o) => o.destinationCountry),
    ])
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Export Management</h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage international export orders, Incoterms, payment settlements, and overseas buyers.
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
            onClick={tab === 'orders' ? openNewOrder : openNewBuyer}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {tab === 'orders' ? 'New Export Order' : 'Add Buyer'}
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
            Export Orders ({state.exportOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('buyers')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
              tab === 'buyers'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            International Buyers ({buyers.length})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 lg:justify-end">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tab === 'orders' ? 'Search order #, buyer, product...' : 'Search buyer, contact...'}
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
              {EXPORT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Table Content */}
      {tab === 'orders' ? (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0B1F3A] text-white text-xs font-medium">
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Buyer & Country</th>
                  <th className="py-3 px-4">Product & HS Code</th>
                  <th className="py-3 px-4 text-right">Qty</th>
                  <th className="py-3 px-4 text-right">Order Value</th>
                  <th className="py-3 px-4">Terms</th>
                  <th className="py-3 px-4">Order Status</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-500">
                      No export orders match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => {
                    const total = order.quantity * order.unitPrice;
                    const inrValue = convertToINR(total, order.currency, state.exchangeRates);
                    return (
                      <tr key={order.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4">
                          <div className="font-mono text-xs font-semibold text-slate-900">
                            {order.orderNumber}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {order.orderDate}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{order.buyerName}</div>
                          <div className="text-xs text-slate-500">{order.destinationCountry}</div>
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
                        <td className="py-3 px-4 text-right">
                          <div className="font-mono tabular-nums font-semibold text-slate-900">
                            {formatCurrency(total, order.currency)}
                          </div>
                          <div className="font-mono tabular-nums text-[11px] text-slate-500">
                            {formatCurrency(inrValue, 'INR', true)}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700">
                          <div className="font-semibold text-slate-900">{order.incoterm}</div>
                          <div className="text-slate-500 truncate max-w-[140px]">
                            {order.paymentTerms}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            aria-label={`Update status for ${order.orderNumber}`}
                            value={order.status}
                            onChange={(e) => {
                              updateExportOrder({
                                ...order,
                                status: e.target.value as ExportOrderStatus,
                              });
                              notify(`Order ${order.orderNumber} status updated to ${e.target.value}.`);
                            }}
                            className="text-xs border border-slate-300 rounded px-2 py-1 bg-white text-slate-800 focus:outline-none focus:border-teal-600"
                          >
                            {EXPORT_STATUSES.map((st) => (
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
                              aria-label={`Edit ${order.orderNumber}`}
                              className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteOrderTarget(order)}
                              aria-label={`Delete ${order.orderNumber}`}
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
                  <th className="py-3 px-4">Company Name</th>
                  <th className="py-3 px-4">Primary Contact</th>
                  <th className="py-3 px-4">Country & Port</th>
                  <th className="py-3 px-4">Product Category</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredBuyers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      No international buyers match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredBuyers.map((buyer) => (
                    <tr key={buyer.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-semibold text-slate-900">{buyer.companyName}</td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800">{buyer.contactPerson}</div>
                        <div className="text-xs text-slate-500">
                          {buyer.email} · {buyer.phone}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800">{buyer.country}</div>
                        <div className="text-xs text-slate-500">
                          {buyer.city} · {buyer.primaryPort}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">{buyer.category}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditBuyer(buyer)}
                            aria-label={`Edit ${buyer.companyName}`}
                            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteBuyerTarget(buyer)}
                            aria-label={`Delete ${buyer.companyName}`}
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

      {/* Export Order Modal */}
      <ModalDialog
        open={orderModalOpen}
        title={editingOrder ? `Edit Export Order ${editingOrder.orderNumber}` : 'Create Export Order'}
        subtitle="Record commercial export contract terms, buyer details, and Incoterms."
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Order Number *</label>
              <input
                type="text"
                value={orderForm.orderNumber}
                onChange={(e) => setOrderForm({ ...orderForm, orderNumber: e.target.value })}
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Destination Country</label>
              <select
                value={orderForm.destinationCountry}
                onChange={(e) => setOrderForm({ ...orderForm, destinationCountry: e.target.value })}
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
            <label className="block text-xs font-medium text-slate-700 mb-1">International Buyer *</label>
            <select
              value={orderForm.buyerId}
              onChange={(e) => {
                const selected = buyers.find((b) => b.id === e.target.value);
                setOrderForm({
                  ...orderForm,
                  buyerId: e.target.value,
                  buyerName: selected ? selected.companyName : orderForm.buyerName,
                  destinationCountry: selected ? selected.country : orderForm.destinationCountry,
                });
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
            >
              <option value="">-- Select registered buyer --</option>
              {buyers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.companyName} ({b.country})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Product Description *</label>
              <input
                type="text"
                value={orderForm.productName}
                onChange={(e) => setOrderForm({ ...orderForm, productName: e.target.value })}
                placeholder="e.g., CNC Precision Stainless Shafts"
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
                placeholder="8483.10"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Quantity *</label>
              <input
                type="number"
                min={1}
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
                placeholder="Units / MT"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Unit Price *</label>
              <input
                type="number"
                min={0.01}
                step="any"
                value={orderForm.unitPrice}
                onChange={(e) => setOrderForm({ ...orderForm, unitPrice: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Incoterm</label>
              <select
                value={orderForm.incoterm}
                onChange={(e) => setOrderForm({ ...orderForm, incoterm: e.target.value as Incoterm })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {INCOTERMS.map((inc) => (
                  <option key={inc} value={inc}>
                    {inc}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Terms</label>
              <select
                value={orderForm.paymentTerms}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, paymentTerms: e.target.value as PaymentTerms })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {PAYMENT_TERMS.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Order Status</label>
              <select
                value={orderForm.status}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, status: e.target.value as ExportOrderStatus })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {EXPORT_STATUSES.map((st) => (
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
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Est. Cost Ratio (%)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={orderForm.estimatedCostPct}
                onChange={(e) =>
                  setOrderForm({ ...orderForm, estimatedCostPct: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded flex items-center justify-between text-xs">
            <span className="text-slate-600">Calculated Order Value:</span>
            <span className="font-mono font-semibold text-slate-900">
              {formatCurrency(orderForm.quantity * orderForm.unitPrice, orderForm.currency)} (
              {formatCurrency(
                convertToINR(
                  orderForm.quantity * orderForm.unitPrice,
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
              {editingOrder ? 'Save Changes' : 'Create Export Order'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Buyer Modal */}
      <ModalDialog
        open={buyerModalOpen}
        title={editingBuyer ? `Edit Buyer: ${editingBuyer.companyName}` : 'Add International Buyer'}
        subtitle="Register an overseas corporate customer for export contracts."
        onClose={() => setBuyerModalOpen(false)}
      >
        <form onSubmit={handleSaveBuyer} className="space-y-4">
          {buyerError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
              {buyerError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company Name *</label>
              <input
                type="text"
                value={buyerForm.companyName}
                onChange={(e) => setBuyerForm({ ...buyerForm, companyName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Contact Person *</label>
              <input
                type="text"
                value={buyerForm.contactPerson}
                onChange={(e) => setBuyerForm({ ...buyerForm, contactPerson: e.target.value })}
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
                value={buyerForm.email}
                onChange={(e) => setBuyerForm({ ...buyerForm, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={buyerForm.phone}
                onChange={(e) => setBuyerForm({ ...buyerForm, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Country</label>
              <select
                value={buyerForm.country}
                onChange={(e) => setBuyerForm({ ...buyerForm, country: e.target.value })}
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
                value={buyerForm.city}
                onChange={(e) => setBuyerForm({ ...buyerForm, city: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Primary Port</label>
              <input
                type="text"
                value={buyerForm.primaryPort}
                onChange={(e) => setBuyerForm({ ...buyerForm, primaryPort: e.target.value })}
                placeholder="e.g., Felixstowe"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Product Category</label>
            <input
              type="text"
              value={buyerForm.category}
              onChange={(e) => setBuyerForm({ ...buyerForm, category: e.target.value })}
              placeholder="e.g., Industrial Hardware & Valves"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
            />
          </div>
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setBuyerModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800"
            >
              {editingBuyer ? 'Save Changes' : 'Register Buyer'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleteOrderTarget)}
        title="Delete Export Order"
        message={`Delete export order ${deleteOrderTarget?.orderNumber ?? ''}? This will update dashboard revenue and report figures immediately.`}
        onConfirm={() => {
          if (deleteOrderTarget) {
            deleteExportOrder(deleteOrderTarget.id);
            notify(`Deleted export order ${deleteOrderTarget.orderNumber}.`);
            setDeleteOrderTarget(null);
          }
        }}
        onCancel={() => setDeleteOrderTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteBuyerTarget)}
        title="Delete International Buyer"
        message={`Remove ${deleteBuyerTarget?.companyName ?? ''} from the international buyer directory?`}
        onConfirm={() => {
          if (deleteBuyerTarget) {
            deletePartner(deleteBuyerTarget.id);
            notify(`Removed buyer ${deleteBuyerTarget.companyName}.`);
            setDeleteBuyerTarget(null);
          }
        }}
        onCancel={() => setDeleteBuyerTarget(null)}
      />
    </div>
  );
};
