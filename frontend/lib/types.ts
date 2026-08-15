export interface Product {
  id: string;
  name: string;
  product_code: string;
  sku?: string;
  selling_price: number;
  cost_price?: number;
  quantity: number;
  reorder_threshold: number;
  unit?: string;
  is_active: boolean;
  created_at: string;
}

export interface Customer {
  id: string;
  full_name: string;
  phone?: string;
  address?: string;
  pan_vat?: string;
  is_active: boolean;
  created_at: string;
}

export interface SaleItem {
  id: string;
  product_id?: string;
  product_name: string;
  sku?: string;
  quantity: number;
  unit_price: number;
  cost_price?: number;
  line_total: number;
}

export interface Sale {
  id: string;
  customer_id?: string;
  invoice_number?: string;
  subtotal: number;
  discount: number;
  total: number;
  payment_method?: string;
  payment_status: string;
  created_at: string;
  line_items: SaleItem[];
}

export interface Supplier {
  id: string;
  name: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  address?: string;
  pan_vat?: string;
  is_active: boolean;
  created_at: string;
}

export interface SupplierPurchaseItem {
  id: string;
  product_id?: string;
  product_name: string;
  quantity: number;
  unit_cost: number;
  line_total: number;
}

export interface SupplierPurchase {
  id: string;
  supplier_id?: string;
  bill_number?: string;
  purchase_date: string;
  total_amount: number;
  created_at: string;
  line_items: SupplierPurchaseItem[];
  supplier?: Supplier;
}

export interface Expense {
  id: string;
  reason: string;
  amount: number;
  expense_date: string;
  created_at: string;
}
