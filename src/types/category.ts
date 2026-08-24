import type { PaginationParams } from "./api";
import type { ProductStatus } from "./common";

export interface Category {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  /** Presente na listagem; ausente em alguns detalhes. */
  productCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryPayload {
  name: string;
  description?: string;
  isActive?: boolean;
}

export interface CategoryListParams extends PaginationParams {
  search?: string;
  status?: ProductStatus;
}
