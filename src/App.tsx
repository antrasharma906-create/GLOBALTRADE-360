import React, { useState } from 'react';
import {
  LayoutDashboard,
  Globe2,
  PackageOpen,
  PackagePlus,
  Ship,
  FileCheck2,
  Landmark,
  BarChart3,
  Bot,
  Menu,
  X,
  RotateCcw,
  Bell,
  AlertTriangle,
  FileClock,
} from 'lucide-react';
import { GlobalTradeProvider, useGlobalTrade } from './context/GlobalTradeContext';
import type { ModuleKey } from './types/trade';
import { DashboardModule } from './components/modules/DashboardModule';
import { CountriesModule } from './components/modules/CountriesModule';
import { ExportsModule } from './components/modules/ExportsModule';
import { ImportsModule } from './components/modules/ImportsModule';
import { LogisticsModule } from './components/modules/LogisticsModule';
import { ComplianceModule } from './components/modules/ComplianceModule';
import { FinanceModule } from './components/modules/FinanceModule';
import { ReportsModule } from './components/modules/ReportsModule';
import { AiAssistantModule } from './components/modules/AiAssistantModule';
import { ToastBanner } from './components/ui/ToastBanner';
import { ConfirmModal } from './components/ui/ConfirmModal';

interface NavItem {
  key: ModuleKey;
  label: string;
  section: 'Operations' | 'Compliance & Finance' | 'Intelligence';
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Global Dashboard', section: 'Operations', icon: LayoutDashboard },
  { key: 'countries', label: 'Country & Markets', section: 'Operations', icon: Globe2 },
  { key: 'exports', label: 'Export Management', section: 'Operations', icon: PackageOpen },
  { key: 'imports', label: 'Import Management', section: 'Operations', icon: PackagePlus },
  { key: 'logistics', label: 'Logistics & Shipments', section: 'Operations', icon: Ship },
  {
    key: 'compliance',
    label: 'Docs & Compliance',
    section: 'Compliance & Finance',
    icon: FileCheck2,
  },
  {
    key: 'finance',
    label: 'International Finance',
    section: 'Compliance & Finance',
    icon: Landmark,
  },
  { key: 'reports', label: 'Reports & Analytics', section: 'Intelligence', icon: BarChart3 },
  { key: 'assistant', label: 'AI Business Assistant', section: 'Intelligence', icon: Bot },
];

const AppShell: React.FC = () => {
  const { activeModule, setActiveModule, resetDemoData, riskAlerts, notify } = useGlobalTrade();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [alertsDropdownOpen, setAlertsDropdownOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((i) => i.key === activeModule) ?? NAV_ITEMS[0];

  const handleSelectModule = (key: ModuleKey) => {
    setActiveModule(key);
    setMobileMenuOpen(false);
  };

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardModule />;
      case 'countries':
        return <CountriesModule />;
      case 'exports':
        return <ExportsModule />;
      case 'imports':
        return <ImportsModule />;
      case 'logistics':
        return <LogisticsModule />;
      case 'compliance':
        return <ComplianceModule />;
      case 'finance':
        return <FinanceModule />;
      case 'reports':
        return <ReportsModule />;
      case 'assistant':
        return <AiAssistantModule />;
      default:
        return <DashboardModule />;
    }
  };

  const sections: Array<NavItem['section']> = [
    'Operations',
    'Compliance & Finance',
    'Intelligence',
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1F3A] text-white">
      {/* Brand Wordmark */}
      <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="text-lg font-bold tracking-tight text-white whitespace-nowrap">
            GLOBALTRADE 360
          </div>
          <div className="text-[11px] text-teal-300 mt-0.5">
            BharatApex Exim · IEC 0394028175
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Primary Sidebar">
        {sections.map((section) => (
          <div key={section}>
            <div className="px-3 mb-2 text-[11px] font-semibold text-slate-400 tracking-wide">
              {section}
            </div>
            <div className="space-y-1">
              {NAV_ITEMS.filter((item) => item.section === section).map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectModule(item.key)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-left whitespace-nowrap ${
                      active
                        ? 'bg-teal-600/25 text-teal-200 border border-teal-500/30'
                        : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-teal-300' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Workspace Controls */}
      <div className="p-4 border-t border-white/10 space-y-3">
        <button
          type="button"
          onClick={() => setResetConfirmOpen(true)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-white/5 hover:bg-white/10 border border-white/10 rounded-md transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5 text-teal-300" />
          Reset Demo Dataset
        </button>
        <div className="text-[11px] text-slate-400 leading-snug">
          Mumbai & Nhava Sheva Operations · Academic ERP Simulation
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile / Tablet Slide-over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] h-full shadow-xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-semibold text-slate-900 hidden sm:inline whitespace-nowrap">
                GlobalTrade 360
              </span>
              <span className="text-slate-400 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="text-slate-600 truncate">{currentNav.section}</span>
              <span className="text-slate-400" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-teal-800 truncate">{currentNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0 relative">
            <span className="hidden md:inline text-xs text-slate-500 whitespace-nowrap">
              Base Currency: <span className="font-mono font-semibold text-slate-700">INR</span>
            </span>

            {/* Functional Risk Alerts Notification Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAlertsDropdownOpen((o) => !o)}
                aria-expanded={alertsDropdownOpen}
                aria-label="Open risk alert notifications"
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  riskAlerts.activeAlertCount > 0
                    ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Bell className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>Risk Alerts</span>
                <span className="font-mono tabular-nums px-1.5 py-0.5 rounded bg-white border border-amber-200 text-slate-900">
                  {riskAlerts.activeAlertCount}
                </span>
              </button>

              {alertsDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAlertsDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 z-50 bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
                    <div className="px-4 py-3 bg-[#0B1F3A] text-white flex items-center justify-between">
                      <span className="text-xs font-semibold">
                        Risk Alert Notifications ({riskAlerts.activeAlertCount})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAlertsDropdownOpen(false);
                          setActiveModule('dashboard');
                        }}
                        className="text-[11px] text-teal-300 hover:text-teal-200 font-medium"
                      >
                        View Dashboard
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {riskAlerts.activeAlertCount === 0 ? (
                        <div className="p-4 text-xs text-slate-500 text-center">
                          No active At-Risk shipments or overdue Pending documents.
                        </div>
                      ) : (
                        <>
                          {riskAlerts.atRiskShipments.map(({ alertId, shipment, daysRemaining }) => (
                            <button
                              key={alertId}
                              type="button"
                              onClick={() => {
                                setAlertsDropdownOpen(false);
                                setActiveModule('logistics');
                              }}
                              className="w-full text-left px-4 py-3 hover:bg-amber-50/70 flex items-start gap-2.5 transition-colors"
                            >
                              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-900">
                                  {shipment.shipmentId} · At Risk (
                                  {daysRemaining === 0 ? 'Due today' : `${daysRemaining}d left`})
                                </div>
                                <div className="text-[11px] text-slate-600 truncate">
                                  {shipment.orderNumber} · {shipment.originCountry} →{' '}
                                  {shipment.destinationCountry}
                                </div>
                              </div>
                            </button>
                          ))}
                          {riskAlerts.stalePendingDocuments.map(
                            ({ alertId, document, daysOpen }) => (
                              <button
                                key={alertId}
                                type="button"
                                onClick={() => {
                                  setAlertsDropdownOpen(false);
                                  setActiveModule('compliance');
                                }}
                                className="w-full text-left px-4 py-3 hover:bg-red-50/60 flex items-start gap-2.5 transition-colors"
                              >
                                <FileClock className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-slate-900">
                                    {document.documentType} · Pending {daysOpen}d (&gt; 7d)
                                  </div>
                                  <div className="text-[11px] text-slate-600 truncate">
                                    {document.orderNumber} · {document.referenceNumber} ·{' '}
                                    {document.country}
                                  </div>
                                </div>
                              </button>
                            )
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {activeModule !== 'assistant' && (
              <button
                type="button"
                onClick={() => setActiveModule('assistant')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#143461] transition-colors whitespace-nowrap shrink-0"
              >
                <Bot className="w-3.5 h-3.5 text-teal-300" />
                AI Assistant
              </button>
            )}
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {renderModule()}
        </main>

        {/* Academic Disclaimer Footer */}
        <footer className="bg-white border-t border-slate-200 px-4 sm:px-6 lg:px-8 py-4">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
            <p className="leading-relaxed">
              GlobalTrade 360 is an academic simulation of an International Business Management
              enterprise software system. It is not an actual customs platform, ERP product or
              government portal.
            </p>
            <span className="font-mono text-[11px] text-slate-400 whitespace-nowrap shrink-0">
              BharatApex Exim · Simulation Data
            </span>
          </div>
        </footer>
      </div>

      <ToastBanner />

      <ConfirmModal
        open={resetConfirmOpen}
        title="Reset Demonstration Data"
        message="Restore all countries, export/import orders, shipments, trade documents, and financial transactions back to the original GlobalTrade 360 synthetic dataset?"
        confirmLabel="Restore Demo Data"
        onConfirm={() => {
          resetDemoData();
          setResetConfirmOpen(false);
          notify('All demonstration data restored to initial defaults.', 'info');
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
};

export default function App() {
  return (
    <GlobalTradeProvider>
      <AppShell />
    </GlobalTradeProvider>
  );
}
