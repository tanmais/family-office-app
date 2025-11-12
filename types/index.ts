// Database Models
export interface Entity {
  id: number;
  name: string;
  type?: string;
  tax_id?: string;
  description?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Portfolio {
  id: number;
  name: string;
  entity_id: number;
  entity_name?: string;
  description?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface FundManager {
  id: number;
  name: string;
  type?: string;
  sub_category?: string;
  description?: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Security {
  id: number;
  name: string;
  ticker?: string;
  fund_manager_id?: number;
  fund_manager_name?: string;
  strategy?: string;
  asset_class?: string;
  currency: string;
  inception_date?: Date;
  security_data_detail_type_id?: number;
  detail_type_name?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface SecurityDataDetailType {
  id: number;
  name: string;
  description?: string;
  field_schema: FieldSchema;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  created_by?: number;
  updated_by?: number;
}

export interface FieldSchema {
  sections: SchemaSection[];
}

export interface SchemaSection {
  title: string;
  fields: SchemaField[];
}

export interface SchemaField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'date' | 'select';
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export interface SecurityDetailData {
  id: number;
  security_id: number;
  field_key: string;
  field_value: string;
  data_date?: Date;
  version: number;
  is_current: boolean;
  created_at: Date;
  updated_at: Date;
  created_by?: number;
  updated_by?: number;
}

export interface TransactionType {
  id: number;
  code: string;
  name: string;
  description?: string;
  is_active: boolean;
  created_at: Date;
}

export interface Transaction {
  id: number;
  portfolio_id: number;
  portfolio_name?: string;
  security_id: number;
  security_name?: string;
  transaction_type_id: number;
  transaction_type_code?: string;
  transaction_date: Date;
  quantity?: number;
  price?: number;
  amount: number;
  currency: string;
  notes?: string;
  created_by?: number;
  created_at: Date;
  updated_at: Date;
}

export interface SecurityPrice {
  id: number;
  security_id: number;
  security_name?: string;
  portfolio_id: number;
  portfolio_name?: string;
  entity_name?: string;
  price_date: Date;
  price: number;
  currency: string;
  source?: string;
  created_at: Date;
}

export interface User {
  id: number;
  email: string;
  password_hash?: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface QueryResult<T = any> {
  rows: T[];
  columns: string[];
  row_count: number;
}

export interface QueryParam {
  value: any;
  type: 'string' | 'integer' | 'float' | 'boolean' | 'date' | 'timestamp' | 'json';
}

// Dashboard Types
export interface FundMetrics {
  entity_name: string;
  portfolio_name: string;
  fund_manager: string;
  fund_name: string;
  security_id: number;
  portfolio_id: number;
  total_commitment: number;
  contributions: number;
  unfunded_commitments: number;
  distributions: number;
  valuation: number;
  dpi: number;
  tvpi: number;
  pme: number | null;
  irr: number;
}

// Filter Types
export interface DashboardFilters {
  selectedDate: Date;
  fundManagers: string[];
  securities: string[];
  entities: string[];
  portfolios: string[];
}

export interface TransactionFilters {
  portfolio_id?: number;
  security_id?: number;
  transaction_type_id?: number;
  start_date?: Date;
  end_date?: Date;
}
