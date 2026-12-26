
export interface ReportDateFilters {
  from_date?: string;
  to_date?: string;
  reseller_id?: number;
}

export interface DeliveryReportRow {
  id: number;
  document_number: string;
  reseller_id: number;
  reseller_name: string;
  document_date: string;
  total_amount: number;
  status: string;
}

export interface ReportReversalRow {
  id: number;
  document_number: string;
  reseller_name: string;
  reversal_date: string;
  amount: number;
}

/** السندات المعكوسة خلال الفترة وصافيها مع الأصلية. */
interface ReversalTotals {
  reversed_count: number;
  reversed_amount: number;
  net_amount: number;
  reversals: ReportReversalRow[];
}

export interface DeliveryReport extends ReversalTotals {
  total_count: number;
  total_amount: number;
  deliveries: DeliveryReportRow[];
}

export interface PaymentReportRow {
  id: number;
  document_number: string;
  reseller_id: number;
  reseller_name: string;
  payment_date: string;
  amount: number;
  payment_method: string | null;
  status: string;
}

export interface PaymentReport extends ReversalTotals {
  total_count: number;
  total_amount: number;
  payments: PaymentReportRow[];
}

export interface ResellerBalanceReportRow {
  reseller_id: number;
  reseller_name: string;
  total_debit: number;
  total_credit: number;
  balance: number;
}

export interface ResellerBalanceReport {
  total_resellers: number;
  debtor_count: number;
  creditor_count: number;
  balanced_count: number;
  total_debt: number;
  total_credit_balance: number;
  balances: ResellerBalanceReportRow[];
}

export interface PeriodSummaryReport {
  from_date: string | null;
  to_date: string | null;
  total_deliveries: number;
  deliveries_count: number;
  total_payments: number;
  payments_count: number;
  total_returns: number;
  returns_count: number;
  reversed_deliveries: number;
  reversed_deliveries_count: number;
  reversed_payments: number;
  reversed_payments_count: number;
  reversed_returns: number;
  reversed_returns_count: number;
  net_movement: number;
  /** حركة الحساب من القيود (تشمل العكوسات في تاريخها). */
  account: {
    opening_balance: number;
    total_debit: number;
    total_credit: number;
    closing_balance: number;
  };
}
