import { create } from 'zustand';

// Types - kept for reference but data now comes from Supabase
export interface Warehouse {
  id: string;
  name: string;
  type: 'central' | 'branch' | 'mobile' | 'storage';
}

export interface Category {
  id: string;
  name: string;
  default_warehouse_id: string | null;
  custom_field?: string | null;
  custom_field_type?: 'NUMBER' | 'TEXT' | null;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category_id: string | null;
  warehouse_id: string | null;
  quantity: number;
  unit: string;
  cost_price: number;
  sell_price: number;
  custom_field_value?: string | null;
}

export interface Supplier {
  id: string;
  name: string;
  company: string | null;
  phone: string | null;
  total_purchases: number;
  total_amount: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  passport: string | null;
  total_purchases: number;
  debt: number;
  guarantor_id?: string | null;
}

export interface Guarantor {
  id: string;
  name: string;
  phone: string | null;
  relation: string | null;
}

export interface PurchaseItem {
  productId: string;
  quantity: number;
  costPrice: number;
}

export interface Purchase {
  id: string;
  supplier_id: string | null;
  items: PurchaseItem[];
  total_amount: number;
  paid_amount: number;
  date: string;
}

export interface SaleItem {
  productId: string;
  quantity: number;
  price: number;
  discount: number;
}

export interface Sale {
  id: string;
  invoice_number: string;
  customer_id: string | null;
  items: SaleItem[];
  total_amount: number;
  discount: number;
  payment_type: 'cash' | 'installment';
  guarantor_id?: string | null;
  installment_months?: number | null;
  date: string;
  status: 'completed' | 'returned' | 'partial-return';
}

export interface Expense {
  id: string;
  category: string;
  description: string | null;
  amount: number;
  date: string;
}

export interface Return {
  id: string;
  sale_id: string | null;
  items: { productId: string; quantity: number }[];
  refund_amount: number;
  date: string;
}

// UI State Store (for modals, temporary UI state)
interface UIState {
  selectedWarehouseId: string | null;
  setSelectedWarehouseId: (id: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  selectedWarehouseId: null,
  setSelectedWarehouseId: (id) => set({ selectedWarehouseId: id }),
}));
