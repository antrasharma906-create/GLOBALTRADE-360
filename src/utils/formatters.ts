import type { CurrencyCode, ExchangeRates, Shipment } from '../types/trade';

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'AED ',
};

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR', compact = false): string {
  if (!Number.isFinite(amount)) return `${CURRENCY_SYMBOLS[currency]}0`;
  if (compact && currency === 'INR') {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? '-' : '';
    if (abs >= 10_000_000) {
      return `${sign}₹${(abs / 10_000_000).toFixed(2)} Cr`;
    }
    if (abs >= 100_000) {
      return `${sign}₹${(abs / 100_000).toFixed(2)} L`;
    }
  }
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'INR' ? 0 : 2,
  }).format(amount);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-IN').format(value);
}

export function convertToINR(amount: number, currency: CurrencyCode, rates: ExchangeRates): number {
  const rate = rates[currency] ?? 1;
  return amount * rate;
}

export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rates: ExchangeRates
): number {
  const inrAmount = convertToINR(amount, from, rates);
  const targetRate = rates[to] || 1;
  return inrAmount / targetRate;
}

export const SIMULATION_REFERENCE_DATE = '2026-12-01';

export function diffDaysBetween(fromDateStr: string, toDateStr: string): number | null {
  if (!fromDateStr || !toDateStr) return null;
  const fromParts = fromDateStr.split('-').map(Number);
  const toParts = toDateStr.split('-').map(Number);
  if (fromParts.length !== 3 || toParts.length !== 3) return null;
  if (fromParts.some(Number.isNaN) || toParts.some(Number.isNaN)) return null;

  const fromUtc = Date.UTC(fromParts[0], fromParts[1] - 1, fromParts[2]);
  const toUtc = Date.UTC(toParts[0], toParts[1] - 1, toParts[2]);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function getShipmentDaysRemaining(shipment: Shipment): number | null {
  return diffDaysBetween(SIMULATION_REFERENCE_DATE, shipment.expectedDeliveryDate);
}

export function isShipmentAtRisk(shipment: Shipment): boolean {
  if (shipment.status === 'Delivered') return false;
  const daysRemaining = getShipmentDaysRemaining(shipment);
  if (daysRemaining === null) return false;
  return daysRemaining >= 0 && daysRemaining <= 3;
}

export function isShipmentDelayed(shipment: Shipment): boolean {
  if (shipment.status === 'Delivered') {
    if (shipment.actualDeliveryDate && shipment.expectedDeliveryDate) {
      return shipment.actualDeliveryDate > shipment.expectedDeliveryDate;
    }
    return false;
  }
  if (!shipment.expectedDeliveryDate) return false;
  return shipment.expectedDeliveryDate < SIMULATION_REFERENCE_DATE;
}

export function getDocumentOpenDays(issueDate: string): number {
  const days = diffDaysBetween(issueDate, SIMULATION_REFERENCE_DATE);
  return days === null ? 0 : Math.max(0, days);
}

export function isDocumentPendingOverdue(doc: { status: string; issueDate: string }): boolean {
  if (doc.status !== 'Pending') return false;
  return getDocumentOpenDays(doc.issueDate) > 7;
}


export function escapeCSVCell(value: unknown): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportToCSV(filename: string, headers: string[], rows: unknown[][]): void {
  const lines = [
    headers.map(escapeCSVCell).join(','),
    ...rows.map((row) => row.map(escapeCSVCell).join(',')),
  ];
  const csvContent = lines.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
