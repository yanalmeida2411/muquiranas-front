import type { DateRangeParams, PaginationParams } from "./api";

export type ExpenseCategory =
  "SUPPLIES" | "RENT" | "UTILITIES" | "SALARY" | "MAINTENANCE" | "MARKETING" | "TAXES" | "OTHER";

export interface Expense {
  id: string;
  description: string;
  category: ExpenseCategory;
  amount: number;
  /** "YYYY-MM-DD" */
  date: string;
  notes: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpensePayload {
  description: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  notes?: string;
}

export interface ExpenseListParams extends PaginationParams, DateRangeParams {
  category?: ExpenseCategory;
}
