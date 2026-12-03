export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED';

export type RiskLevel = 'Low' | 'Medium' | 'High';

export type Incoterm = 'FOB' | 'CIF' | 'CFR' | 'EXW' | 'DDP' | 'DAP' | 'FCA';

export type PaymentTerms =
  | 'Letter of Credit (L/C)'
  | 'Telegraphic Transfer (T/T 30 Days)'
  | 'Telegraphic Transfer (T/T 60 Days)'
  | 'Advance Payment (100%)'
  | 'Documents Against Payment (D/P)';

export type ExportOrderStatus =
  | 'Draft'
  | 'Confirmed'
  | 'In Production'
  | 'Ready to Ship'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type ImportOrderStatus =
  | 'Ordered'
  | 'Supplier Dispatched'
  | 'At Indian Port'
  | 'Customs Clearance'
  | 'Cleared & Received'
  | 'Cancelled';

export type PaymentSettlementStatus = 'Unpaid' | 'Partial' | 'Paid';

export type ShipmentStage =
  | 'Order Confirmed'
  | 'Processing'
  | 'Customs Clearance'
  | 'Dispatched'
  | 'In Transit'
  | 'Delivered';

export type ShippingMethod =
  | 'Sea Freight (FCL)'
  | 'Sea Freight (LCL)'
  | 'Air Freight'
  | 'Multimodal';

export type DocumentType =
  | 'Import Export Code'
  | 'Commercial Invoice'
  | 'Packing List'
  | 'Bill of Lading'
  | 'Certificate of Origin'
  | 'Shipping Bill'
  | 'Letter of Credit';

export type DocumentStatus = 'Pending' | 'Submitted' | 'Verified' | 'Missing';

export type ModuleKey =
  | 'dashboard'
  | 'countries'
  | 'exports'
  | 'imports'
  | 'logistics'
  | 'compliance'
  | 'finance'
  | 'reports'
  | 'assistant';

export interface CountryProfile {
  id: string;
  name: string;
  isoCode: string;
  region: string;
  primaryCurrency: CurrencyCode;
  riskLevel: RiskLevel;
  marketOpportunities: string;
  politicalEconomicRisks: string;
  tradeAgreementNotes: string;
  targetAnnualExportINR: number;
  estimatedMarginPct: number;
}

export interface TradePartner {
  id: string;
  type: 'buyer' | 'supplier';
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  primaryPort: string;
  category: string;
}

export interface ExportOrder {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  productName: string;
  hsCode: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  currency: CurrencyCode;
  destinationCountry: string;
  incoterm: Incoterm;
  paymentTerms: PaymentTerms;
  status: ExportOrderStatus;
  paymentStatus: PaymentSettlementStatus;
  estimatedCostPct: number;
  orderDate: string;
}

export interface ImportOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  productName: string;
  hsCode: string;
  quantity: number;
  unit: string;
  supplierCountry: string;
  currency: CurrencyCode;
  purchaseValue: number;
  estimatedImportCosts: number;
  status: ImportOrderStatus;
  paymentStatus: PaymentSettlementStatus;
  orderDate: string;
}

export interface Shipment {
  id: string;
  shipmentId: string;
  orderNumber: string;
  direction: 'Export' | 'Import';
  originCountry: string;
  destinationCountry: string;
  shippingMethod: ShippingMethod;
  carrierName: string;
  containerNumber: string;
  dispatchDate: string;
  expectedDeliveryDate: string;
  actualDeliveryDate?: string;
  status: ShipmentStage;
  delayReason?: string;
}

export interface TradeDocument {
  id: string;
  orderNumber: string;
  country: string;
  documentType: DocumentType;
  referenceNumber: string;
  status: DocumentStatus;
  issueDate: string;
  notes: string;
}

export interface ComplianceChecklistItem {
  id: string;
  country: string;
  requirement: string;
  authorityOrStandard: string;
  completed: boolean;
}

export interface FinancialTransaction {
  id: string;
  transactionRef: string;
  orderNumber: string;
  type: 'Export Receivable' | 'Import Payable';
  counterparty: string;
  country: string;
  currency: CurrencyCode;
  amount: number;
  status: 'Pending' | 'Settled';
  paymentMethod: string;
  transactionDate: string;
}

export type ExchangeRates = Record<CurrencyCode, number>;

export interface GlobalTradeState {
  countries: CountryProfile[];
  partners: TradePartner[];
  exportOrders: ExportOrder[];
  importOrders: ImportOrder[];
  shipments: Shipment[];
  documents: TradeDocument[];
  complianceChecklist: ComplianceChecklistItem[];
  transactions: FinancialTransaction[];
  exchangeRates: ExchangeRates;
}
