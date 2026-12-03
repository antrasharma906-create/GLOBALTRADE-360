import React, { useMemo, useState } from 'react';
import { Download, Plus, Pencil, Trash2, Search, ArrowLeftRight } from 'lucide-react';
import { useGlobalTrade } from '../../context/GlobalTradeContext';
import type { CountryProfile, CurrencyCode, RiskLevel } from '../../types/trade';
import { formatCurrency, exportToCSV } from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { ModalDialog } from '../ui/ModalDialog';
import { ConfirmModal } from '../ui/ConfirmModal';

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'AED', 'INR'];
const RISK_LEVELS: RiskLevel[] = ['Low', 'Medium', 'High'];

const EMPTY_COUNTRY: Omit<CountryProfile, 'id'> = {
  name: '',
  isoCode: '',
  region: 'Europe',
  primaryCurrency: 'USD',
  riskLevel: 'Low',
  marketOpportunities: '',
  politicalEconomicRisks: '',
  tradeAgreementNotes: '',
  targetAnnualExportINR: 10000000,
  estimatedMarginPct: 20,
};

export const CountriesModule: React.FC = () => {
  const {
    state,
    countryPerformance,
    addCountry,
    updateCountry,
    deleteCountry,
    notify,
  } = useGlobalTrade();

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('All');
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    state.countries.slice(0, 3).map((c) => c.id)
  );
  const [showCompare, setShowCompare] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CountryProfile | null>(null);
  const [form, setForm] = useState<Omit<CountryProfile, 'id'>>(EMPTY_COUNTRY);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CountryProfile | null>(null);

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.countries.filter((c) => {
      const matchesRisk = riskFilter === 'All' || c.riskLevel === riskFilter;
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.isoCode.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q) ||
        c.marketOpportunities.toLowerCase().includes(q);
      return matchesRisk && matchesQuery;
    });
  }, [state.countries, search, riskFilter]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) {
        notify('Select up to 4 markets for side-by-side comparison.', 'info');
        return prev;
      }
      return [...prev, id];
    });
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_COUNTRY);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (country: CountryProfile) => {
    setEditing(country);
    const { id: _id, ...rest } = country;
    setForm(rest);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.isoCode.trim()) {
      setFormError('Country name and 3-letter ISO code are required.');
      return;
    }
    if (!form.marketOpportunities.trim() || !form.politicalEconomicRisks.trim()) {
      setFormError('Please enter both market opportunities and political/economic risks.');
      return;
    }
    if (form.targetAnnualExportINR < 0 || form.estimatedMarginPct < 0 || form.estimatedMarginPct > 100) {
      setFormError('Target export budget must be positive and margin must be 0–100%.');
      return;
    }

    const payload: Omit<CountryProfile, 'id'> = {
      ...form,
      name: form.name.trim(),
      isoCode: form.isoCode.trim().toUpperCase().slice(0, 3),
      region: form.region.trim() || 'Global',
    };

    if (editing) {
      updateCountry({ ...payload, id: editing.id });
      notify(`Updated market profile for ${payload.name}.`);
    } else {
      addCountry(payload);
      notify(`Added new market profile: ${payload.name}.`);
    }
    setModalOpen(false);
  };

  const handleExportCSV = () => {
    exportToCSV(
      'globaltrade360-country-markets.csv',
      [
        'Country',
        'ISO',
        'Region',
        'Currency',
        'Risk Level',
        'Export Orders',
        'Export Revenue (INR)',
        'Import Spend (INR)',
        'Target Export (INR)',
        'Market Opportunities',
        'Political & Economic Risks',
      ],
      state.countries.map((c) => {
        const perf = countryPerformance.find((p) => p.country === c.name);
        return [
          c.name,
          c.isoCode,
          c.region,
          c.primaryCurrency,
          c.riskLevel,
          perf?.exportOrderCount ?? 0,
          Math.round(perf?.exportRevenueINR ?? 0),
          Math.round(perf?.importSpendINR ?? 0),
          c.targetAnnualExportINR,
          c.marketOpportunities,
          c.politicalEconomicRisks,
        ];
      })
    );
    notify('Country market profiles exported to CSV.');
  };

  const comparedCountries = state.countries.filter((c) => compareIds.includes(c.id));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Country & Market Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Evaluate target international markets, monitor geopolitical/FX risks, and compare export performance.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Country
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search country, ISO code, region, or opportunity..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
          />
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {['All', 'Low', 'Medium', 'High'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setRiskFilter(lvl)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  riskFilter === lvl
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl === 'All' ? 'All Risks' : `${lvl} Risk`}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowCompare((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
              showCompare
                ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Compare ({comparedCountries.length})
          </button>
        </div>
      </div>

      {/* Side-by-Side Comparison Panel */}
      {showCompare && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                International Market Comparison Matrix
              </h2>
              <p className="text-xs text-slate-500">
                Toggle checkboxes in the country directory below to compare up to 4 markets
              </p>
            </div>
          </div>
          {comparedCountries.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              Select at least one country below to compare market metrics.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-600">
                    <th className="py-3 px-4 w-44">Dimension</th>
                    {comparedCountries.map((c) => (
                      <th key={c.id} className="py-3 px-4 font-semibold text-slate-900">
                        {c.name} <span className="font-mono text-xs text-slate-400">{c.isoCode}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 px-4 text-xs font-medium text-slate-500">Risk Profile</td>
                    {comparedCountries.map((c) => (
                      <td key={c.id} className="py-2.5 px-4">
                        <StatusBadge label={`${c.riskLevel} Risk`} />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-xs font-medium text-slate-500">Export Revenue</td>
                    {comparedCountries.map((c) => {
                      const perf = countryPerformance.find((p) => p.country === c.name);
                      return (
                        <td key={c.id} className="py-2.5 px-4 font-mono tabular-nums font-semibold text-slate-900">
                          {formatCurrency(perf?.exportRevenueINR ?? 0, 'INR')}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-xs font-medium text-slate-500">Import Spend</td>
                    {comparedCountries.map((c) => {
                      const perf = countryPerformance.find((p) => p.country === c.name);
                      return (
                        <td key={c.id} className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                          {formatCurrency(perf?.importSpendINR ?? 0, 'INR')}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-xs font-medium text-slate-500">Target Attainment</td>
                    {comparedCountries.map((c) => {
                      const perf = countryPerformance.find((p) => p.country === c.name);
                      const pct =
                        c.targetAnnualExportINR > 0
                          ? Math.round(((perf?.exportRevenueINR ?? 0) / c.targetAnnualExportINR) * 100)
                          : 0;
                      return (
                        <td key={c.id} className="py-2.5 px-4 font-mono tabular-nums text-xs text-teal-800">
                          {pct}% of {formatCurrency(c.targetAnnualExportINR, 'INR', true)}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-xs font-medium text-slate-500 align-top">
                      Trade Agreement
                    </td>
                    {comparedCountries.map((c) => (
                      <td key={c.id} className="py-2.5 px-4 text-xs text-slate-600 align-top">
                        {c.tradeAgreementNotes || 'Standard MFN'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Country Directory Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0B1F3A] text-white text-xs font-medium">
                <th className="py-3 px-4 w-10">Cmp</th>
                <th className="py-3 px-4">Country & Region</th>
                <th className="py-3 px-4">Risk</th>
                <th className="py-3 px-4">Opportunities & Risks Summary</th>
                <th className="py-3 px-4 text-right">Export Orders</th>
                <th className="py-3 px-4 text-right">Export Revenue</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredCountries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No matching countries found. Adjust filters or add a new country market.
                  </td>
                </tr>
              ) : (
                filteredCountries.map((country) => {
                  const perf = countryPerformance.find((p) => p.country === country.name);
                  const isCompared = compareIds.includes(country.id);

                  return (
                    <tr key={country.id} className="hover:bg-slate-50/80 align-top">
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          checked={isCompared}
                          onChange={() => toggleCompare(country.id)}
                          aria-label={`Compare ${country.name}`}
                          className="w-4 h-4 accent-teal-700 rounded cursor-pointer mt-0.5"
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{country.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {country.isoCode} · {country.region} · {country.primaryCurrency}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge label={country.riskLevel} />
                      </td>
                      <td className="py-3.5 px-4 max-w-md">
                        <p className="text-xs text-slate-700 leading-relaxed">
                          <span className="font-semibold text-slate-900">Opportunity:</span>{' '}
                          {country.marketOpportunities}
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed mt-1">
                          <span className="font-semibold text-slate-800">Risk:</span>{' '}
                          {country.politicalEconomicRisks}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                        {perf?.exportOrderCount ?? 0}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(perf?.exportRevenueINR ?? 0, 'INR')}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(country)}
                            aria-label={`Edit ${country.name}`}
                            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(country)}
                            aria-label={`Delete ${country.name}`}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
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

      {/* Add/Edit Country Modal */}
      <ModalDialog
        open={modalOpen}
        title={editing ? `Edit Market: ${editing.name}` : 'Add Country & Market Profile'}
        subtitle="Record strategic market opportunities, trade terms, and risk assessments."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Country Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Japan"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ISO Code (3-char) *
              </label>
              <input
                type="text"
                maxLength={3}
                value={form.isoCode}
                onChange={(e) => setForm({ ...form, isoCode: e.target.value.toUpperCase() })}
                placeholder="JPN"
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Region</label>
              <input
                type="text"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                placeholder="East Asia"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Primary Trading Currency
              </label>
              <select
                value={form.primaryCurrency}
                onChange={(e) =>
                  setForm({ ...form, primaryCurrency: e.target.value as CurrencyCode })
                }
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Risk Level</label>
              <select
                value={form.riskLevel}
                onChange={(e) => setForm({ ...form, riskLevel: e.target.value as RiskLevel })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-teal-600"
              >
                {RISK_LEVELS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Annual Export (INR)
              </label>
              <input
                type="number"
                min={0}
                value={form.targetAnnualExportINR}
                onChange={(e) =>
                  setForm({ ...form, targetAnnualExportINR: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Estimated Margin (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.estimatedMarginPct}
                onChange={(e) => setForm({ ...form, estimatedMarginPct: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Market Opportunities *
            </label>
            <textarea
              rows={2}
              value={form.marketOpportunities}
              onChange={(e) => setForm({ ...form, marketOpportunities: e.target.value })}
              placeholder="Describe product demand, buyer segments, and tariff advantages..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Political & Economic Risks *
            </label>
            <textarea
              rows={2}
              value={form.politicalEconomicRisks}
              onChange={(e) => setForm({ ...form, politicalEconomicRisks: e.target.value })}
              placeholder="Describe regulatory, currency, logistics, or geopolitical risks..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Trade Agreement / Tariff Notes
            </label>
            <input
              type="text"
              value={form.tradeAgreementNotes}
              onChange={(e) => setForm({ ...form, tradeAgreementNotes: e.target.value })}
              placeholder="e.g., India-Japan CEPA preferential duty terms"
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
              {editing ? 'Save Changes' : 'Create Country Profile'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Country Profile"
        message={`Remove ${deleteTarget?.name ?? ''} from Country & Market Management? Existing orders referencing this country will remain intact.`}
        onConfirm={() => {
          if (deleteTarget) {
            deleteCountry(deleteTarget.id);
            notify(`Removed ${deleteTarget.name} from market profiles.`);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
