export interface Transaction {
  id: string;
  amount: number;
  categoryId: string;
  date: string; // ISO 8601 YYYY-MM-DD or full ISO timestamp
  note?: string;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export type TransactionFormData = {
  amount: string;
  categoryId: string;
  date: string;
  note?: string;
};

export interface TransactionFilter {
  searchQuery?: string;
  categoryId?: string;
  startDate?: string;
  endDate?: string;
  month?: string; // YYYY-MM format
}
