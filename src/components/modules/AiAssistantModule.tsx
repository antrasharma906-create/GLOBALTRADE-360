import React, { useMemo, useState } from 'react';
import { Send, Bot, User, Info, Loader2, Trash2 } from 'lucide-react';
import { useGlobalTrade } from '../../context/GlobalTradeContext';
import { formatCurrency, isShipmentDelayed } from '../../utils/formatters';

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  error?: boolean;
}

const SUGGESTED_PROMPTS = [
  'Summarise our current international business performance across exports, imports, and P&L.',
  'Which countries generate the highest recorded export revenue and estimated profit?',
  'Explain potential trade and logistics risks based on our entered country profiles and shipments.',
  'Suggest structured market research questions before expanding exports to Germany and Australia.',
  'Summarise all pending or missing trade documentation that requires immediate action.',
  'Explain key international trade terms in our orders: FOB, CIF, DDP, Shipping Bill, and Letter of Credit.',
];

export const AiAssistantModule: React.FC = () => {
  const { state, metrics, countryPerformance } = useGlobalTrade();

  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am the GlobalTrade 360 AI Business Assistant. I can analyse your live export/import orders, identify top revenue countries, review entered country risks, summarise pending trade documents, suggest market research questions, and explain international trade terminology.\n\nSelect a quick analysis prompt or ask your own question below.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const contextSummary = useMemo(() => {
    return {
      kpis: {
        totalInternationalOrders: metrics.totalOrders,
        exportOrderCount: metrics.exportOrderCount,
        importOrderCount: metrics.importOrderCount,
        totalExportRevenueINR: formatCurrency(metrics.totalExportRevenueINR, 'INR'),
        totalImportExpenditureINR: formatCurrency(metrics.totalImportExpenditureINR, 'INR'),
        estimatedNetTradeSurplusINR: formatCurrency(metrics.estimatedProfitLossINR, 'INR'),
        activeShipments: metrics.activeShipmentsCount,
        pendingShipments: metrics.pendingShipmentsCount,
        delayedShipments: metrics.delayedShipmentsCount,
        pendingDocuments: metrics.pendingDocumentsCount,
        outstandingPaymentsINR: formatCurrency(metrics.outstandingPaymentsINR, 'INR'),
      },
      countryPerformance: countryPerformance.map((c) => ({
        country: c.country,
        riskLevel: c.riskLevel,
        exportOrders: c.exportOrderCount,
        exportRevenueINR: Math.round(c.exportRevenueINR),
        estimatedProfitINR: Math.round(c.estimatedExportProfitINR),
        importSpendINR: Math.round(c.importSpendINR),
      })),
      countryRiskProfiles: state.countries.map((c) => ({
        country: c.name,
        riskLevel: c.riskLevel,
        opportunities: c.marketOpportunities,
        politicalEconomicRisks: c.politicalEconomicRisks,
        tradeAgreements: c.tradeAgreementNotes,
      })),
      pendingOrMissingDocuments: state.documents
        .filter((d) => d.status === 'Pending' || d.status === 'Missing')
        .map((d) => ({
          orderNumber: d.orderNumber,
          country: d.country,
          documentType: d.documentType,
          status: d.status,
          reference: d.referenceNumber,
          notes: d.notes,
        })),
      delayedShipments: state.shipments
        .filter((s) => isShipmentDelayed(s))
        .map((s) => ({
          shipmentId: s.shipmentId,
          orderNumber: s.orderNumber,
          route: `${s.originCountry} -> ${s.destinationCountry}`,
          status: s.status,
          expectedDeliveryDate: s.expectedDeliveryDate,
          delayReason: s.delayReason,
        })),
      illustrativeExchangeRatesToINR: state.exchangeRates,
    };
  }, [state, metrics, countryPerformance]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          history: nextHistory
            .filter((m) => m.id !== 'welcome' && !m.error)
            .map((m) => ({ role: m.role, content: m.content })),
          contextSummary,
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || data.error) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            content: data.error || 'Unable to reach AI Business Assistant service.',
            error: true,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: data.reply || 'No response received.',
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: 'Network error while contacting the server AI endpoint. Please try again.',
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            AI Business Assistant
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Query live trade performance, country risks, pending documentation, market research, and trade terminology.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMessages((prev) => prev.slice(0, 1))}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 self-start sm:self-auto"
        >
          <Trash2 className="w-3.5 h-3.5 text-slate-500" />
          Clear Conversation
        </button>
      </div>

      {/* Mandatory AI Advisory Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex items-start gap-3 text-xs text-amber-950">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Advisory Notice:</span> All AI outputs are analytical
          suggestions generated from your simulation records. They do not constitute verified legal,
          customs, financial, tax, or commercial market advice.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Prompt Panel */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 h-fit">
          <h2 className="text-sm font-semibold text-slate-900">Guided Trade Analysis</h2>
          <p className="text-xs text-slate-500">
            Click any prompt to query your current GlobalTrade 360 records.
          </p>
          <div className="space-y-2 pt-1">
            {SUGGESTED_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendPrompt(q)}
                className="w-full text-left px-3 py-2.5 text-xs text-slate-700 bg-slate-50 hover:bg-teal-50 hover:text-teal-900 border border-slate-200 hover:border-teal-300 rounded-md transition-colors disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Chat Interface */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg flex flex-col h-[580px] overflow-hidden">
          <div className="px-5 py-3.5 bg-[#0B1F3A] text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Bot className="w-4 h-4 text-teal-300" />
              <span className="text-sm font-semibold">GlobalTrade 360 Intelligence</span>
            </div>
            <span className="text-[11px] text-slate-300">
              Suggestions Only · Not Verified Legal/Financial Advice
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${
                  msg.role === 'user' ? 'flex-row-reverse' : ''
                }`}
              >
                <div
                  className={`w-7 h-7 rounded flex items-center justify-center shrink-0 ${
                    msg.role === 'user'
                      ? 'bg-teal-700 text-white'
                      : msg.error
                        ? 'bg-red-100 text-red-700'
                        : 'bg-[#0B1F3A] text-teal-300'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <User className="w-4 h-4" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                </div>
                <div
                  className={`max-w-[85%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#0B1F3A] text-white'
                      : msg.error
                        ? 'bg-red-50 border border-red-200 text-red-900'
                        : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.content}
                  {msg.role === 'assistant' && !msg.error && msg.id !== 'welcome' && (
                    <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                      AI Suggestion — Not verified legal, financial, or market advice.
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded bg-[#0B1F3A] text-teal-300 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 text-sm text-slate-600 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-700" />
                  Analysing live GlobalTrade 360 records...
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-4 bg-white border-t border-slate-200 flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about export performance, trade risks, documents, or Incoterms..."
              disabled={loading}
              className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-teal-600 disabled:bg-slate-50"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              Ask AI
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
