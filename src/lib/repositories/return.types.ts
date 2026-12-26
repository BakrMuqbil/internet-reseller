export type ReturnStatus = "draft" | "posted" | "reversed";

export interface ReturnItemInput {
  delivery_item_id: number;
  quantity: number;
}

export interface ReturnInput {
  reseller_id: number;
  return_date: string;
  notes?: string | null;
  items: ReturnItemInput[];
}

export interface ReturnItem {
  id: number;
  return_id: number;
  delivery_item_id: number;
  quantity: number;
  unit_price: number;
  subtotal: number;
  created_at: string;
}

export interface SalesReturn {
  id: number;
  document_number: string;
  reseller_id: number;
  return_date: string;
  status: ReturnStatus;
  total_amount: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  posted_at: string | null;
  reversed_at: string | null;
  items?: ReturnItem[];
}
