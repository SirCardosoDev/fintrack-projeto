export type TransactionType = "income" | "expense";

export interface User {
  id: number;
  email: string;
}

export interface Transaction {
  id: number;
  description: string;
  /** Valor decimal serializado como string pela API (ex.: "1200.00"). */
  amount: string;
  type: TransactionType;
  category: string;
  date: string;
}

export type TransactionInput = Omit<Transaction, "id">;

export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface CategoryTotal {
  category: string;
  total: string;
}

export interface MonthlySummary {
  year: number;
  month: number;
  income: string;
  expense: string;
  balance: string;
  expenses_by_category: CategoryTotal[];
}

export interface TransactionFilters {
  type?: TransactionType | "";
  category?: string;
  start_date?: string;
  end_date?: string;
  limit?: number;
  offset?: number;
}
