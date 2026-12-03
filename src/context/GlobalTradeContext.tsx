import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import type {
  GlobalTradeState,
  CountryProfile,
  TradePartner,
  ExportOrder,
  ImportOrder,
  Shipment,
  TradeDocument,
  ComplianceChecklistItem,
  FinancialTransaction,
  ExchangeRates,
  ModuleKey,
} from '../types/trade';
import { INITIAL_GLOBAL_TRADE_STATE } from '../data/seedData';
import {
  convertToINR,
  getDocumentOpenDays,
  getShipmentDaysRemaining,
  isDocumentPendingOverdue,
  isShipmentAtRisk,
  isShipmentDelayed,
} from '../utils/formatters';

const STORAGE_KEY = 'globaltrade360_state_v1';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface DashboardMetrics {
  totalOrders: number;
  exportOrderCount: number;
  importOrderCount: number;
  totalExportRevenueINR: number;
  totalImportExpenditureINR: number;
  estimatedProfitLossINR: number;
  activeShipmentsCount: number;
  pendingShipmentsCount: number;
  deliveredShipmentsCount: number;
  delayedShipmentsCount: number;
  countryCount: number;
  pendingDocumentsCount: number;
  outstandingPaymentsINR: number;
  outstandingReceivablesINR: number;
  outstandingPayablesINR: number;
}

export interface CountryPerformanceRow {
  country: string;
  isoCode: string;
  riskLevel: string;
  exportOrderCount: number;
  importOrderCount: number;
  exportRevenueINR: number;
  importSpendINR: number;
  estimatedExportProfitINR: number;
  profitMarginPct: number;
  targetAnnualExportINR: number;
}

export interface AtRiskShipmentAlert {
  alertId: string;
  shipment: Shipment;
  daysRemaining: number;
}

export interface StalePendingDocAlert {
  alertId: string;
  document: TradeDocument;
  daysOpen: number;
}

export interface RiskAlertsSummary {
  atRiskShipments: AtRiskShipmentAlert[];
  stalePendingDocuments: StalePendingDocAlert[];
  delayedShipments: Shipment[];
  activeAlertCount: number;
  totalDetectedCount: number;
  dismissedCount: number;
}

interface GlobalTradeContextValue {
  state: GlobalTradeState;
  activeModule: ModuleKey;
  setActiveModule: (module: ModuleKey) => void;
  toasts: ToastMessage[];
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  metrics: DashboardMetrics;
  countryPerformance: CountryPerformanceRow[];
  riskAlerts: RiskAlertsSummary;
  dismissAlert: (alertId: string) => void;
  restoreDismissedAlerts: () => void;

  // Countries
  addCountry: (item: Omit<CountryProfile, 'id'>) => void;
  updateCountry: (item: CountryProfile) => void;
  deleteCountry: (id: string) => void;

  // Partners (Buyers & Suppliers)
  addPartner: (item: Omit<TradePartner, 'id'>) => void;
  updatePartner: (item: TradePartner) => void;
  deletePartner: (id: string) => void;

  // Export Orders
  addExportOrder: (item: Omit<ExportOrder, 'id'>) => void;
  updateExportOrder: (item: ExportOrder) => void;
  deleteExportOrder: (id: string) => void;

  // Import Orders
  addImportOrder: (item: Omit<ImportOrder, 'id'>) => void;
  updateImportOrder: (item: ImportOrder) => void;
  deleteImportOrder: (id: string) => void;

  // Shipments
  addShipment: (item: Omit<Shipment, 'id'>) => void;
  updateShipment: (item: Shipment) => void;
  deleteShipment: (id: string) => void;

  // Trade Documents
  addDocument: (item: Omit<TradeDocument, 'id'>) => void;
  updateDocument: (item: TradeDocument) => void;
  deleteDocument: (id: string) => void;

  // Compliance Checklist
  toggleChecklistItem: (id: string) => void;
  addChecklistItem: (item: Omit<ComplianceChecklistItem, 'id'>) => void;
  deleteChecklistItem: (id: string) => void;

  // Financial Transactions & Exchange Rates
  addTransaction: (item: Omit<FinancialTransaction, 'id'>) => void;
  updateTransaction: (item: FinancialTransaction) => void;
  deleteTransaction: (id: string) => void;
  updateExchangeRates: (rates: ExchangeRates) => void;

  // Reset
  resetDemoData: () => void;
}

const GlobalTradeContext = createContext<GlobalTradeContextValue | null>(null);

function loadInitialState(): GlobalTradeState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_GLOBAL_TRADE_STATE;
    const parsed = JSON.parse(raw) as Partial<GlobalTradeState>;
    if (!parsed || !Array.isArray(parsed.countries) || !Array.isArray(parsed.exportOrders)) {
      return INITIAL_GLOBAL_TRADE_STATE;
    }
    return {
      countries: parsed.countries ?? INITIAL_GLOBAL_TRADE_STATE.countries,
      partners: parsed.partners ?? INITIAL_GLOBAL_TRADE_STATE.partners,
      exportOrders: parsed.exportOrders ?? INITIAL_GLOBAL_TRADE_STATE.exportOrders,
      importOrders: parsed.importOrders ?? INITIAL_GLOBAL_TRADE_STATE.importOrders,
      shipments: parsed.shipments ?? INITIAL_GLOBAL_TRADE_STATE.shipments,
      documents: parsed.documents ?? INITIAL_GLOBAL_TRADE_STATE.documents,
      complianceChecklist: parsed.complianceChecklist ?? INITIAL_GLOBAL_TRADE_STATE.complianceChecklist,
      transactions: parsed.transactions ?? INITIAL_GLOBAL_TRADE_STATE.transactions,
      exchangeRates: parsed.exchangeRates ?? INITIAL_GLOBAL_TRADE_STATE.exchangeRates,
    };
  } catch {
    return INITIAL_GLOBAL_TRADE_STATE;
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const GlobalTradeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<GlobalTradeState>(loadInitialState);
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota warnings silently
    }
  }, [state]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissAlert = useCallback((alertId: string) => {
    setDismissedAlertIds((prev) => (prev.includes(alertId) ? prev : [...prev, alertId]));
  }, []);

  const restoreDismissedAlerts = useCallback(() => {
    setDismissedAlertIds([]);
  }, []);

  // Countries
  const addCountry = useCallback((item: Omit<CountryProfile, 'id'>) => {
    setState((prev) => ({
      ...prev,
      countries: [...prev.countries, { ...item, id: makeId('cnt') }],
    }));
  }, []);

  const updateCountry = useCallback((item: CountryProfile) => {
    setState((prev) => ({
      ...prev,
      countries: prev.countries.map((c) => (c.id === item.id ? item : c)),
    }));
  }, []);

  const deleteCountry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      countries: prev.countries.filter((c) => c.id !== id),
    }));
  }, []);

  // Partners
  const addPartner = useCallback((item: Omit<TradePartner, 'id'>) => {
    setState((prev) => ({
      ...prev,
      partners: [...prev.partners, { ...item, id: makeId('prt') }],
    }));
  }, []);

  const updatePartner = useCallback((item: TradePartner) => {
    setState((prev) => ({
      ...prev,
      partners: prev.partners.map((p) => (p.id === item.id ? item : p)),
    }));
  }, []);

  const deletePartner = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      partners: prev.partners.filter((p) => p.id !== id),
    }));
  }, []);

  // Export Orders
  const addExportOrder = useCallback((item: Omit<ExportOrder, 'id'>) => {
    setState((prev) => ({
      ...prev,
      exportOrders: [{ ...item, id: makeId('exp') }, ...prev.exportOrders],
    }));
  }, []);

  const updateExportOrder = useCallback((item: ExportOrder) => {
    setState((prev) => ({
      ...prev,
      exportOrders: prev.exportOrders.map((o) => (o.id === item.id ? item : o)),
    }));
  }, []);

  const deleteExportOrder = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      exportOrders: prev.exportOrders.filter((o) => o.id !== id),
    }));
  }, []);

  // Import Orders
  const addImportOrder = useCallback((item: Omit<ImportOrder, 'id'>) => {
    setState((prev) => ({
      ...prev,
      importOrders: [{ ...item, id: makeId('imp') }, ...prev.importOrders],
    }));
  }, []);

  const updateImportOrder = useCallback((item: ImportOrder) => {
    setState((prev) => ({
      ...prev,
      importOrders: prev.importOrders.map((o) => (o.id === item.id ? item : o)),
    }));
  }, []);

  const deleteImportOrder = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      importOrders: prev.importOrders.filter((o) => o.id !== id),
    }));
  }, []);

  // Shipments
  const addShipment = useCallback((item: Omit<Shipment, 'id'>) => {
    setState((prev) => ({
      ...prev,
      shipments: [{ ...item, id: makeId('shp') }, ...prev.shipments],
    }));
  }, []);

  const updateShipment = useCallback((item: Shipment) => {
    setState((prev) => ({
      ...prev,
      shipments: prev.shipments.map((s) => (s.id === item.id ? item : s)),
    }));
  }, []);

  const deleteShipment = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      shipments: prev.shipments.filter((s) => s.id !== id),
    }));
  }, []);

  // Documents
  const addDocument = useCallback((item: Omit<TradeDocument, 'id'>) => {
    setState((prev) => ({
      ...prev,
      documents: [{ ...item, id: makeId('doc') }, ...prev.documents],
    }));
  }, []);

  const updateDocument = useCallback((item: TradeDocument) => {
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) => (d.id === item.id ? item : d)),
    }));
  }, []);

  const deleteDocument = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== id),
    }));
  }, []);

  // Compliance Checklist
  const toggleChecklistItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      complianceChecklist: prev.complianceChecklist.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      ),
    }));
  }, []);

  const addChecklistItem = useCallback((item: Omit<ComplianceChecklistItem, 'id'>) => {
    setState((prev) => ({
      ...prev,
      complianceChecklist: [...prev.complianceChecklist, { ...item, id: makeId('chk') }],
    }));
  }, []);

  const deleteChecklistItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      complianceChecklist: prev.complianceChecklist.filter((item) => item.id !== id),
    }));
  }, []);

  // Financial Transactions & Rates
  const addTransaction = useCallback((item: Omit<FinancialTransaction, 'id'>) => {
    setState((prev) => ({
      ...prev,
      transactions: [{ ...item, id: makeId('txn') }, ...prev.transactions],
    }));
  }, []);

  const updateTransaction = useCallback((item: FinancialTransaction) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) => (t.id === item.id ? item : t)),
    }));
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
  }, []);

  const updateExchangeRates = useCallback((rates: ExchangeRates) => {
    setState((prev) => ({
      ...prev,
      exchangeRates: { ...rates, INR: 1 },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    setState(INITIAL_GLOBAL_TRADE_STATE);
    setDismissedAlertIds([]);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_GLOBAL_TRADE_STATE));
  }, []);

  const metrics = useMemo<DashboardMetrics>(() => {
    const activeExports = state.exportOrders.filter((o) => o.status !== 'Cancelled');
    const activeImports = state.importOrders.filter((o) => o.status !== 'Cancelled');

    const totalExportRevenueINR = activeExports.reduce((sum, o) => {
      const value = o.quantity * o.unitPrice;
      return sum + convertToINR(value, o.currency, state.exchangeRates);
    }, 0);

    const totalImportExpenditureINR = activeImports.reduce((sum, o) => {
      const total = o.purchaseValue + o.estimatedImportCosts;
      return sum + convertToINR(total, o.currency, state.exchangeRates);
    }, 0);

    const activeShipmentsCount = state.shipments.filter(
      (s) =>
        s.status === 'Processing' ||
        s.status === 'Customs Clearance' ||
        s.status === 'Dispatched' ||
        s.status === 'In Transit'
    ).length;

    const pendingShipmentsCount = state.shipments.filter(
      (s) => s.status === 'Order Confirmed' || s.status === 'Processing'
    ).length;

    const deliveredShipmentsCount = state.shipments.filter((s) => s.status === 'Delivered').length;
    const delayedShipmentsCount = state.shipments.filter((s) => isShipmentDelayed(s)).length;

    const pendingDocumentsCount = state.documents.filter(
      (d) => d.status === 'Pending' || d.status === 'Missing'
    ).length;

    const pendingTransactions = state.transactions.filter((t) => t.status === 'Pending');
    const outstandingReceivablesINR = pendingTransactions
      .filter((t) => t.type === 'Export Receivable')
      .reduce((sum, t) => sum + convertToINR(t.amount, t.currency, state.exchangeRates), 0);

    const outstandingPayablesINR = pendingTransactions
      .filter((t) => t.type === 'Import Payable')
      .reduce((sum, t) => sum + convertToINR(t.amount, t.currency, state.exchangeRates), 0);

    return {
      totalOrders: activeExports.length + activeImports.length,
      exportOrderCount: activeExports.length,
      importOrderCount: activeImports.length,
      totalExportRevenueINR,
      totalImportExpenditureINR,
      estimatedProfitLossINR: totalExportRevenueINR - totalImportExpenditureINR,
      activeShipmentsCount,
      pendingShipmentsCount,
      deliveredShipmentsCount,
      delayedShipmentsCount,
      countryCount: state.countries.length,
      pendingDocumentsCount,
      outstandingPaymentsINR: outstandingReceivablesINR + outstandingPayablesINR,
      outstandingReceivablesINR,
      outstandingPayablesINR,
    };
  }, [state]);

  const countryPerformance = useMemo<CountryPerformanceRow[]>(() => {
    const names = new Set<string>(state.countries.map((c) => c.name));
    state.exportOrders.forEach((o) => names.add(o.destinationCountry));
    state.importOrders.forEach((o) => names.add(o.supplierCountry));

    return Array.from(names)
      .map((countryName) => {
        const profile = state.countries.find((c) => c.name === countryName);
        const exports = state.exportOrders.filter(
          (o) => o.destinationCountry === countryName && o.status !== 'Cancelled'
        );
        const imports = state.importOrders.filter(
          (o) => o.supplierCountry === countryName && o.status !== 'Cancelled'
        );

        const exportRevenueINR = exports.reduce(
          (sum, o) => sum + convertToINR(o.quantity * o.unitPrice, o.currency, state.exchangeRates),
          0
        );

        const estimatedExportProfitINR = exports.reduce((sum, o) => {
          const revINR = convertToINR(o.quantity * o.unitPrice, o.currency, state.exchangeRates);
          const margin = Math.max(0, 100 - (o.estimatedCostPct ?? 75)) / 100;
          return sum + revINR * margin;
        }, 0);

        const importSpendINR = imports.reduce(
          (sum, o) =>
            sum + convertToINR(o.purchaseValue + o.estimatedImportCosts, o.currency, state.exchangeRates),
          0
        );

        const profitMarginPct =
          exportRevenueINR > 0 ? (estimatedExportProfitINR / exportRevenueINR) * 100 : 0;

        return {
          country: countryName,
          isoCode: profile?.isoCode ?? countryName.slice(0, 3).toUpperCase(),
          riskLevel: profile?.riskLevel ?? 'Medium',
          exportOrderCount: exports.length,
          importOrderCount: imports.length,
          exportRevenueINR,
          importSpendINR,
          estimatedExportProfitINR,
          profitMarginPct,
          targetAnnualExportINR: profile?.targetAnnualExportINR ?? 0,
        };
      })
      .sort((a, b) => b.exportRevenueINR - a.exportRevenueINR);
  }, [state]);

  const riskAlerts = useMemo<RiskAlertsSummary>(() => {
    const allAtRiskShipments: AtRiskShipmentAlert[] = state.shipments
      .filter((s) => isShipmentAtRisk(s))
      .map((shipment) => ({
        alertId: `shp-risk-${shipment.id}`,
        shipment,
        daysRemaining: getShipmentDaysRemaining(shipment) ?? 0,
      }))
      .sort((a, b) => a.daysRemaining - b.daysRemaining);

    const allStalePendingDocs: StalePendingDocAlert[] = state.documents
      .filter((d) => isDocumentPendingOverdue(d))
      .map((document) => ({
        alertId: `doc-pending-${document.id}`,
        document,
        daysOpen: getDocumentOpenDays(document.issueDate),
      }))
      .sort((a, b) => b.daysOpen - a.daysOpen);

    const delayedShipments = state.shipments.filter((s) => isShipmentDelayed(s));

    const atRiskShipments = allAtRiskShipments.filter(
      (a) => !dismissedAlertIds.includes(a.alertId)
    );
    const stalePendingDocuments = allStalePendingDocs.filter(
      (a) => !dismissedAlertIds.includes(a.alertId)
    );

    const totalDetectedCount = allAtRiskShipments.length + allStalePendingDocs.length;
    const activeAlertCount = atRiskShipments.length + stalePendingDocuments.length;

    return {
      atRiskShipments,
      stalePendingDocuments,
      delayedShipments,
      activeAlertCount,
      totalDetectedCount,
      dismissedCount: Math.max(0, totalDetectedCount - activeAlertCount),
    };
  }, [state.shipments, state.documents, dismissedAlertIds]);

  const value: GlobalTradeContextValue = {
    state,
    activeModule,
    setActiveModule,
    toasts,
    notify,
    dismissToast,
    metrics,
    countryPerformance,
    riskAlerts,
    dismissAlert,
    restoreDismissedAlerts,
    addCountry,
    updateCountry,
    deleteCountry,
    addPartner,
    updatePartner,
    deletePartner,
    addExportOrder,
    updateExportOrder,
    deleteExportOrder,
    addImportOrder,
    updateImportOrder,
    deleteImportOrder,
    addShipment,
    updateShipment,
    deleteShipment,
    addDocument,
    updateDocument,
    deleteDocument,
    toggleChecklistItem,
    addChecklistItem,
    deleteChecklistItem,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    updateExchangeRates,
    resetDemoData,
  };

  return <GlobalTradeContext.Provider value={value}>{children}</GlobalTradeContext.Provider>;
};

export function useGlobalTrade(): GlobalTradeContextValue {
  const ctx = useContext(GlobalTradeContext);
  if (!ctx) {
    throw new Error('useGlobalTrade must be used within a GlobalTradeProvider');
  }
  return ctx;
}
