import React, { useMemo, useState } from 'react';
import { Download, Plus, Pencil, Trash2, Search, CheckSquare, Square, Info } from 'lucide-react';
import { useGlobalTrade } from '../../context/GlobalTradeContext';
import type { DocumentStatus, DocumentType, TradeDocument } from '../../types/trade';
import {
  exportToCSV,
  getDocumentOpenDays,
  isDocumentPendingOverdue,
} from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { ModalDialog } from '../ui/ModalDialog';
import { ConfirmModal } from '../ui/ConfirmModal';

const DOCUMENT_TYPES: DocumentType[] = [
  'Import Export Code',
  'Commercial Invoice',
  'Packing List',
  'Bill of Lading',
  'Certificate of Origin',
  'Shipping Bill',
  'Letter of Credit',
];

const DOCUMENT_STATUSES: DocumentStatus[] = ['Pending', 'Submitted', 'Verified', 'Missing'];

export const ComplianceModule: React.FC = () => {
  const {
    state,
    addDocument,
    updateDocument,
    deleteDocument,
    toggleChecklistItem,
    addChecklistItem,
    deleteChecklistItem,
    notify,
  } = useGlobalTrade();

  const [tab, setTab] = useState<'documents' | 'checklists'>('documents');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [stalePendingOnly, setStalePendingOnly] = useState(false);
  const [checklistCountry, setChecklistCountry] = useState('United Kingdom');

  const [docModalOpen, setDocModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<TradeDocument | null>(null);
  const [docError, setDocError] = useState('');
  const [deleteDocTarget, setDeleteDocTarget] = useState<TradeDocument | null>(null);

  const [docForm, setDocForm] = useState<Omit<TradeDocument, 'id'>>({
    orderNumber: '',
    country: 'United Kingdom',
    documentType: 'Commercial Invoice',
    referenceNumber: '',
    status: 'Pending',
    issueDate: '2026-12-01',
    notes: '',
  });

  const [newRequirement, setNewRequirement] = useState('');
  const [newAuthority, setNewAuthority] = useState('');

  const allOrderOptions = useMemo(() => {
    return [
      ...state.exportOrders.map((o) => ({
        orderNumber: o.orderNumber,
        country: o.destinationCountry,
      })),
      ...state.importOrders.map((o) => ({
        orderNumber: o.poNumber,
        country: o.supplierCountry,
      })),
    ];
  }, [state.exportOrders, state.importOrders]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.documents.filter((d) => {
      const okStatus = statusFilter === 'All' || d.status === statusFilter;
      const okType = typeFilter === 'All' || d.documentType === typeFilter;
      const okStale = !stalePendingOnly || isDocumentPendingOverdue(d);
      const okQuery =
        !q ||
        d.orderNumber.toLowerCase().includes(q) ||
        d.referenceNumber.toLowerCase().includes(q) ||
        d.country.toLowerCase().includes(q) ||
        d.documentType.toLowerCase().includes(q);
      return okStatus && okType && okStale && okQuery;
    });
  }, [state.documents, search, statusFilter, typeFilter, stalePendingOnly]);

  const checklistCountries = useMemo(() => {
    return Array.from(
      new Set([
        ...state.countries.map((c) => c.name),
        ...state.complianceChecklist.map((i) => i.country),
      ])
    );
  }, [state.countries, state.complianceChecklist]);

  const currentChecklist = useMemo(
    () => state.complianceChecklist.filter((i) => i.country === checklistCountry),
    [state.complianceChecklist, checklistCountry]
  );

  const openNewDoc = () => {
    const first = allOrderOptions[0];
    setEditingDoc(null);
    setDocForm({
      orderNumber: first?.orderNumber ?? '',
      country: first?.country ?? 'United Kingdom',
      documentType: 'Commercial Invoice',
      referenceNumber: '',
      status: 'Pending',
      issueDate: '2026-12-01',
      notes: '',
    });
    setDocError('');
    setDocModalOpen(true);
  };

  const openEditDoc = (doc: TradeDocument) => {
    setEditingDoc(doc);
    const { id: _id, ...rest } = doc;
    setDocForm(rest);
    setDocError('');
    setDocModalOpen(true);
  };

  const handleSaveDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docForm.orderNumber.trim() || !docForm.referenceNumber.trim()) {
      setDocError('Order number and document reference number are required.');
      return;
    }
    if (editingDoc) {
      updateDocument({ ...docForm, id: editingDoc.id });
      notify(`Updated ${docForm.documentType} (${docForm.referenceNumber}).`);
    } else {
      addDocument(docForm);
      notify(`Recorded ${docForm.documentType} for ${docForm.orderNumber}.`);
    }
    setDocModalOpen(false);
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRequirement.trim()) return;
    addChecklistItem({
      country: checklistCountry,
      requirement: newRequirement.trim(),
      authorityOrStandard: newAuthority.trim() || 'Customs / Trade Authority',
      completed: false,
    });
    setNewRequirement('');
    setNewAuthority('');
    notify(`Added compliance checklist item for ${checklistCountry}.`);
  };

  const handleExportCSV = () => {
    exportToCSV(
      'globaltrade360-trade-documents.csv',
      [
        'Order Number',
        'Country',
        'Document Type',
        'Reference Number',
        'Status',
        'Issue Date',
        'Days Open',
        'Pending > 7d Flag',
        'Notes',
      ],
      filteredDocs.map((d) => [
        d.orderNumber,
        d.country,
        d.documentType,
        d.referenceNumber,
        d.status,
        d.issueDate,
        getDocumentOpenDays(d.issueDate),
        isDocumentPendingOverdue(d) ? 'Pending > 7d' : 'No',
        d.notes,
      ])
    );
    notify('Trade documentation register exported to CSV.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Trade Documentation & Compliance
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track IEC, Invoices, Packing Lists, Bills of Lading, Certificates of Origin, Shipping Bills, and L/Cs.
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
            onClick={openNewDoc}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Record Document
          </button>
        </div>
      </div>

      {/* Explicit Academic Compliance Disclaimer */}
      <div className="bg-slate-100 border border-slate-200 rounded-lg px-4 py-3 flex items-start gap-3 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#0B1F3A] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-900">Compliance Simulation Notice:</span> Document
          statuses and country-wise checklists are tracked manually for academic workflow simulation.
          GlobalTrade 360 does not perform automated legal verification or connect to DGFT / ICEGATE
          customs portals.
        </div>
      </div>

      {/* Status Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {DOCUMENT_STATUSES.map((st) => {
          const count = state.documents.filter((d) => d.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => {
                setTab('documents');
                setStatusFilter(statusFilter === st ? 'All' : st);
              }}
              className={`text-left p-4 rounded-lg border transition-all ${
                statusFilter === st && tab === 'documents'
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-teal-600/60'
              }`}
            >
              <div
                className={`text-xs font-medium ${
                  statusFilter === st && tab === 'documents' ? 'text-teal-300' : 'text-slate-500'
                }`}
              >
                {st} Documents
              </div>
              <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums">{count}</div>
            </button>
          );
        })}
      </div>

      {/* Tabs + Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md self-start">
          <button
            type="button"
            onClick={() => setTab('documents')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
              tab === 'documents'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Document Register ({state.documents.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('checklists')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
              tab === 'checklists'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Country Compliance Checklists
          </button>
        </div>

        {tab === 'documents' && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 lg:justify-end">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order #, ref #, country..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
            >
              <option value="All">All Document Types</option>
              {DOCUMENT_TYPES.map((dt) => (
                <option key={dt} value={dt}>
                  {dt}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setStalePendingOnly((v) => !v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                stalePendingOnly
                  ? 'bg-red-700 text-white border-red-700'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              Pending &gt; 7d ({state.documents.filter((d) => isDocumentPendingOverdue(d)).length})
            </button>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
            >
              <option value="All">All Statuses</option>
              {DOCUMENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {tab === 'documents' ? (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0B1F3A] text-white text-xs font-medium">
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Document Type</th>
                  <th className="py-3 px-4">Reference #</th>
                  <th className="py-3 px-4">Country</th>
                  <th className="py-3 px-4">Issue Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredDocs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      No trade documents match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredDocs.map((doc) => {
                    const pendingOverdue = isDocumentPendingOverdue(doc);
                    const openDays = getDocumentOpenDays(doc.issueDate);
                    return (
                      <tr
                        key={doc.id}
                        className={
                          pendingOverdue
                            ? 'bg-amber-50/70 hover:bg-amber-50'
                            : 'hover:bg-slate-50/80'
                        }
                      >
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-teal-800">
                          {doc.orderNumber}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">{doc.documentType}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-700">
                          {doc.referenceNumber}
                        </td>
                        <td className="py-3 px-4 text-slate-700">{doc.country}</td>
                        <td className="py-3 px-4 font-mono text-xs tabular-nums">
                          <div className={pendingOverdue ? 'text-red-700 font-semibold' : 'text-slate-600'}>
                            {doc.issueDate}
                          </div>
                          {doc.status === 'Pending' && (
                            <div
                              className={`text-[11px] ${
                                pendingOverdue ? 'text-red-700 font-semibold' : 'text-slate-500'
                              }`}
                            >
                              {openDays}d open{pendingOverdue ? ' (> 7d)' : ''}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2 flex-wrap">
                            <select
                              aria-label={`Update status for ${doc.referenceNumber}`}
                              value={doc.status}
                              onChange={(e) => {
                                updateDocument({
                                  ...doc,
                                  status: e.target.value as DocumentStatus,
                                });
                                notify(`${doc.documentType} marked ${e.target.value}.`);
                              }}
                              className="text-xs border border-slate-300 rounded px-2 py-1 bg-white text-slate-800 focus:outline-none focus:border-teal-600"
                            >
                              {DOCUMENT_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                            <StatusBadge label={pendingOverdue ? 'Pending > 7d' : doc.status} />
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                          {doc.notes}
                        </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditDoc(doc)}
                            aria-label={`Edit ${doc.referenceNumber}`}
                            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteDocTarget(doc)}
                            aria-label={`Delete ${doc.referenceNumber}`}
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Country Selector */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <h2 className="text-sm font-semibold text-slate-900 px-2 pb-2 border-b border-slate-100">
              Select Destination / Origin Market
            </h2>
            {checklistCountries.map((country) => {
              const items = state.complianceChecklist.filter((i) => i.country === country);
              const done = items.filter((i) => i.completed).length;
              const active = checklistCountry === country;
              return (
                <button
                  key={country}
                  type="button"
                  onClick={() => setChecklistCountry(country)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-sm transition-colors ${
                    active
                      ? 'bg-[#0B1F3A] text-white font-medium'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{country}</span>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-teal-300' : 'text-slate-500'
                    }`}
                  >
                    {done}/{items.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Checklist Detail */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {checklistCountry} — Customs & Regulatory Checklist
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manual pre-shipment readiness checklist (reference only, not automated legal verification).
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-teal-800 tabular-nums">
                {currentChecklist.filter((i) => i.completed).length} of {currentChecklist.length}{' '}
                completed
              </span>
            </div>

            <div className="space-y-2.5">
              {currentChecklist.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  No checklist items configured for {checklistCountry} yet. Add one below.
                </p>
              ) : (
                currentChecklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 p-3 border border-slate-200 rounded-md hover:bg-slate-50/60"
                  >
                    <button
                      type="button"
                      onClick={() => toggleChecklistItem(item.id)}
                      className="flex items-start gap-3 text-left flex-1"
                    >
                      {item.completed ? (
                        <CheckSquare className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div
                          className={`text-sm ${
                            item.completed ? 'line-through text-slate-400' : 'text-slate-900 font-medium'
                          }`}
                        >
                          {item.requirement}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Reference Authority: {item.authorityOrStandard}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteChecklistItem(item.id);
                        notify('Checklist item removed.');
                      }}
                      aria-label="Remove checklist item"
                      className="p-1 text-slate-400 hover:text-red-700 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddChecklist}
              className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <input
                type="text"
                value={newRequirement}
                onChange={(e) => setNewRequirement(e.target.value)}
                placeholder="Add compliance prerequisite..."
                className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newAuthority}
                  onChange={(e) => setNewAuthority(e.target.value)}
                  placeholder="Authority"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap"
                >
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Modal */}
      <ModalDialog
        open={docModalOpen}
        title={editingDoc ? `Edit ${editingDoc.documentType}` : 'Record Trade Document'}
        subtitle="Log customs, shipping, or banking trade documents against an international order."
        onClose={() => setDocModalOpen(false)}
      >
        <form onSubmit={handleSaveDoc} className="space-y-4">
          {docError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
              {docError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Order Number *</label>
              <select
                value={docForm.orderNumber}
                onChange={(e) => {
                  const found = allOrderOptions.find((o) => o.orderNumber === e.target.value);
                  setDocForm({
                    ...docForm,
                    orderNumber: e.target.value,
                    country: found?.country ?? docForm.country,
                  });
                }}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
                required
              >
                <option value="">-- Select Order --</option>
                {allOrderOptions.map((o) => (
                  <option key={o.orderNumber} value={o.orderNumber}>
                    {o.orderNumber} ({o.country})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Country</label>
              <input
                type="text"
                value={docForm.country}
                onChange={(e) => setDocForm({ ...docForm, country: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Document Type</label>
              <select
                value={docForm.documentType}
                onChange={(e) =>
                  setDocForm({ ...docForm, documentType: e.target.value as DocumentType })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {DOCUMENT_TYPES.map((dt) => (
                  <option key={dt} value={dt}>
                    {dt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reference / Document # *
              </label>
              <input
                type="text"
                value={docForm.referenceNumber}
                onChange={(e) => setDocForm({ ...docForm, referenceNumber: e.target.value })}
                placeholder="e.g., INV-2026-884"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={docForm.status}
                onChange={(e) =>
                  setDocForm({ ...docForm, status: e.target.value as DocumentStatus })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {DOCUMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Issue Date</label>
              <input
                type="date"
                value={docForm.issueDate}
                onChange={(e) => setDocForm({ ...docForm, issueDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={docForm.notes}
              onChange={(e) => setDocForm({ ...docForm, notes: e.target.value })}
              placeholder="Enter customs broker remarks, bank reference, or filing instructions..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDocModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800"
            >
              {editingDoc ? 'Save Changes' : 'Save Document'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleteDocTarget)}
        title="Delete Trade Document"
        message={`Delete ${deleteDocTarget?.documentType ?? ''} (${deleteDocTarget?.referenceNumber ?? ''}) from the compliance register?`}
        onConfirm={() => {
          if (deleteDocTarget) {
            deleteDocument(deleteDocTarget.id);
            notify(`Deleted document ${deleteDocTarget.referenceNumber}.`);
            setDeleteDocTarget(null);
          }
        }}
        onCancel={() => setDeleteDocTarget(null)}
      />
    </div>
  );
};
