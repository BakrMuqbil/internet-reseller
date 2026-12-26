export interface ResellerOption {
  id: number;
  name: string;
  status: string;
}

export interface CategoryOption {
  id: number;
  name: string;
  wholesale_price: number;
  status: string;
}

export interface DeliveryFormItem {
  rowId: string;
  category_id: number;
  quantity: number;
}

export const createEmptyItem = (): DeliveryFormItem => ({
  rowId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  category_id: 0,
  quantity: 1,
});
