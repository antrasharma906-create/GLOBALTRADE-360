import React, { useMemo, useState } from 'react';
import { Download, Plus, Pencil, Trash2, Search, ArrowRightLeft, Info } from 'lucide-react';
import { useGlobalTrade } from '../../context/GlobalTradeContext';
import type { CurrencyCode, ExchangeRates, FinancialTransaction } from '../../types/trade';
import { convertCurrency, convertToINR, formatCurrency, exportToCSV } from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { ModalDialog } from '../ui/ModalDialog';
import { ConfirmModal } from '../ui/ConfirmModal';

const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP', 'AED'];
const FOREIGN_CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'AED'];

export const FinanceModule: React.FC = () => {
  const {
    state,
    metrics,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    updateExchangeRates,
    notify,
  } = useGlobalTrade();

  // Currency converter state
  const [convAmount, setConvAmount] = useState<number>(10000);
  const [convFrom, setConvFrom] = useState<CurrencyCode>('USD');
  const [convTo, setConvTo] = useState<CurrencyCode>('INR');

  // Editable illustrative exchange rates
  const [rateInputs, setRateInputs] = useState<ExchangeRates>(state.exchangeRates);

  // Transaction filters & modal
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FinancialTransaction | null>(null);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<FinancialTransaction | null>(null);

  const [form, setForm] = useState<Omit<FinancialTransaction, 'id'>>({
    transactionRef: '',
    orderNumber: '',
    type: 'Export Receivable',
    counterparty: '',
    country: 'United Kingdom',
    currency: 'USD',
    amount: 10000,
    status: 'Pending',
    paymentMethod: 'SWIFT Wire Transfer',
    transactionDate: '2026-12-01',
  });

  const convertedOutput = useMemo(
    () => convertCurrency(convAmount || 0, convFrom, convTo, state.exchangeRates),
    [convAmount, convFrom, convTo, state.exchangeRates]
  );

  const settledReceivablesINR = useMemo(
    () =>
      state.transactions
        .filter((t) => t.type === 'Export Receivable' && t.status === 'Settled')
        .reduce((s, t) => s + convertToINR(t.amount, t.currency, state.exchangeRates), 0),
    [state.transactions, state.exchangeRates]
  );

  const settledPayablesINR = useMemo(
    () =>
      state.transactions
        .filter((t) => t.type === 'Import Payable' && t.status === 'Settled')
        .reduce((s, t) => s + convertToINR(t.amount, t.currency, state.exchangeRates), 0),
    [state.transactions, state.exchangeRates]
  );

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.transactions.filter((t) => {
      const okType = typeFilter === 'All' || t.type === typeFilter;
      const okStatus = statusFilter === 'All' || t.status === statusFilter;
      const okQuery =
        !q ||
        t.transactionRef.toLowerCase().includes(q) ||
        t.orderNumber.toLowerCase().includes(q) ||
        t.counterparty.toLowerCase().includes(q) ||
        t.country.toLowerCase().includes(q);
      return okType && okStatus && okQuery;
    });
  }, [state.transactions, search, typeFilter, statusFilter]);

  const handleApplyRates = (e: React.FormEvent) => {
    e.preventDefault();
    for (const cur of FOREIGN_CURRENCIES) {
      if (!Number.isFinite(rateInputs[cur]) || rateInputs[cur] <= 0) {
        notify(`Exchange rate for ${cur} must be greater than zero.`, 'error');
        return;
      }
    }
    updateExchangeRates({ ...rateInputs, INR: 1 });
    notify('Illustrative exchange rates updated across all dashboards and reports.');
  };

  const openNew = () => {
    setEditing(null);
    setForm({
      transactionRef: `TXN-${910 + state.transactions.length}`,
      orderNumber: state.exportOrders[0]?.orderNumber ?? '',
      type: 'Export Receivable',
      counterparty: state.exportOrders[0]?.buyerName ?? '',
      country: state.exportOrders[0]?.destinationCountry ?? 'United Kingdom',
      currency: 'USD',
      amount: 15000,
      status: 'Pending',
      paymentMethod: 'Letter of Credit (L/C)',
      transactionDate: '2026-12-01',
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (txn: FinancialTransaction) => {
    setEditing(txn);
    const { id: _id, ...rest } = txn;
    setForm(rest);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.transactionRef.trim() || !form.counterparty.trim() || form.amount <= 0) {
      setFormError('Reference, counterparty, and a positive amount are required.');
      return;
    }
    if (editing) {
      updateTransaction({ ...form, id: editing.id });
      notify(`Updated transaction ${form.transactionRef}.`);
    } else {
      addTransaction(form);
      notify(`Recorded transaction ${form.transactionRef}.`);
    }
    setModalOpen(false);
  };

  const handleExportCSV = () => {
    exportToCSV(
      'globaltrade360-financial-transactions.csv',
      [
        'Reference',
        'Date',
        'Order Number',
        'Type',
        'Counterparty',
        'Country',
        'Currency',
        'Amount',
        'INR Equivalent (Illustrative)',
        'Status',
        'Payment Method',
      ],
      filteredTransactions.map((t) => [
        t.transactionRef,
        t.transactionDate,
        t.orderNumber,
        t.type,
        t.counterparty,
        t.country,
        t.currency,
        t.amount,
        Math.round(convertToINR(t.amount, t.currency, state.exchangeRates)),
        t.status,
        t.paymentMethod,
      ])
    );
    notify('International financial transactions exported to CSV.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            International Financial Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor export receivables, import payables, estimated P&L, and multi-currency conversions (INR, USD, EUR, GBP, AED).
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
            Record Transaction
          </button>
        </div>
      </div>

      {/* P&L and Receivables / Payables Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Total Export Revenue</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrency(metrics.totalExportRevenueINR, 'INR', true)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {formatCurrency(metrics.totalExportRevenueINR, 'INR')}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Total Import Expenditure</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrency(metrics.totalImportExpenditureINR, 'INR', true)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {formatCurrency(metrics.totalImportExpenditureINR, 'INR')}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Estimated Profit / Loss</div>
          <div
            className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
              metrics.estimatedProfitLossINR >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatCurrency(metrics.estimatedProfitLossINR, 'INR', true)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Export Revenue minus Landed Import Spend
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Receivables vs. Payables</div>
          <div className="mt-2 space-y-1 text-xs font-mono tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-600 font-sans">Pending Receivables:</span>
              <span className="font-semibold text-teal-800">
                {formatCurrency(metrics.outstandingReceivablesINR, 'INR', true)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 font-sans">Collected Receivables:</span>
              <span className="text-slate-800">
                {formatCurrency(settledReceivablesINR, 'INR', true)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 font-sans">Pending Payables:</span>
              <span className="font-semibold text-red-700">
                {formatCurrency(metrics.outstandingPayablesINR, 'INR', true)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 font-sans">Settled Payables:</span>
              <span className="text-slate-800">
                {formatCurrency(settledPayablesINR, 'INR', true)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Illustrative Exchange Rate Manager & Currency Converter */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Editable Rates */}
        <form
          onSubmit={handleApplyRates}
          className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Illustrative Exchange Rates (to INR)
              </h2>
              <p className="text-xs text-amber-800 mt-1 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 shrink-0" />
                Manually entered illustrative rates for academic simulation — not live market FX rates.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {FOREIGN_CURRENCIES.map((cur) => (
              <div key={cur}>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  1 {cur} = INR
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={rateInputs[cur]}
                  onChange={(e) =>
                    setRateInputs({ ...rateInputs, [cur]: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#143461] transition-colors"
            >
              Apply Illustrative Rates
            </button>
          </div>
        </form>

        {/* Currency Converter */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Multi-Currency Trade Converter
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Converts between INR, USD, EUR, GBP, and AED using your configured illustrative rates.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Amount</label>
              <input
                type="number"
                min={0}
                step="any"
                value={convAmount}
                onChange={(e) => setConvAmount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">From</label>
              <select
                value={convFrom}
                onChange={(e) => setConvFrom(e.target.value as CurrencyCode)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">To</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConvFrom(convTo);
                    setConvTo(convFrom);
                  }}
                  aria-label="Swap currencies"
                  className="p-2 border border-slate-300 rounded-md text-slate-600 hover:bg-slate-50 shrink-0"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                </button>
                <select
                  value={convTo}
                  onChange={(e) => setConvTo(e.target.value as CurrencyCode)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-between">
            <span className="text-xs text-slate-600">Illustrative Converted Amount</span>
            <span className="text-lg font-bold font-mono tabular-nums text-[#0B1F3A]">
              {formatCurrency(convertedOutput, convTo)}
            </span>
          </div>
        </div>
      </div>

      {/* Transaction Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, order #, counterparty, country..."
            className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
          />
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
          >
            <option value="All">All Types</option>
            <option value="Export Receivable">Export Receivables</option>
            <option value="Import Payable">Import Payables</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Settled">Settled</option>
          </select>
        </div>
      </div>

      {/* Transactions Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0B1F3A] text-white text-xs font-medium">
                <th className="py-3 px-4">Ref & Date</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Counterparty & Country</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">INR (Illustrative)</th>
                <th className="py-3 px-4">Settlement</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No financial transactions match your filters.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((txn) => {
                  const inr = convertToINR(txn.amount, txn.currency, state.exchangeRates);
                  return (
                    <tr key={txn.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs font-semibold text-slate-900">
                          {txn.transactionRef}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {txn.transactionDate}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-800">{txn.type}</td>
                      <td className="py-3 px-4 font-mono text-xs text-teal-800">
                        {txn.orderNumber}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{txn.counterparty}</div>
                        <div className="text-xs text-slate-500">
                          {txn.country} · {txn.paymentMethod}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                        {formatCurrency(txn.amount, txn.currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(inr, 'INR')}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const next = txn.status === 'Settled' ? 'Pending' : 'Settled';
                              updateTransaction({ ...txn, status: next });
                              notify(`Transaction ${txn.transactionRef} marked ${next}.`);
                            }}
                            title="Click to toggle settlement status"
                            className="cursor-pointer"
                          >
                            <StatusBadge label={txn.status} />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(txn)}
                            aria-label={`Edit ${txn.transactionRef}`}
                            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(txn)}
                            aria-label={`Delete ${txn.transactionRef}`}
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
        title={editing ? `Edit Transaction ${editing.transactionRef}` : 'Record Trade Transaction'}
        subtitle="Log an export receivable or import payable settlement."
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
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Transaction Ref *
              </label>
              <input
                type="text"
                value={form.transactionRef}
                onChange={(e) => setForm({ ...form, transactionRef: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Order Number</label>
              <input
                type="text"
                value={form.orderNumber}
                onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={form.transactionDate}
                onChange={(e) => setForm({ ...form, transactionDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    type: e.target.value as 'Export Receivable' | 'Import Payable',
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                <option value="Export Receivable">Export Receivable</option>
                <option value="Import Payable">Import Payable</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Counterparty *</label>
              <input
                type="text"
                value={form.counterparty}
                onChange={(e) => setForm({ ...form, counterparty: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Country</label>
              <input
                type="text"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Currency</label>
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value as CurrencyCode })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Amount *</label>
              <input
                type="number"
                min={1}
                step="any"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Method</label>
              <input
                type="text"
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as 'Pending' | 'Settled' })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                <option value="Pending">Pending</option>
                <option value="Settled">Settled</option>
              </select>
            </div>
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
              {editing ? 'Save Changes' : 'Record Transaction'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Financial Transaction"
        message={`Delete transaction ${deleteTarget?.transactionRef ?? ''}? Receivables and payables totals will update immediately.`}
        onConfirm={() => {
          if (deleteTarget) {
            deleteTransaction(deleteTarget.id);
            notify(`Deleted transaction ${deleteTarget.transactionRef}.`);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
