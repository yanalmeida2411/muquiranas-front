import type { PaginationParams } from "./api";
import type { EntityRef, ProductStatus, ProductUnit } from "./common";

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  description: string;
  categoryId: string | null;
  category: EntityRef | null;
  costPrice: number;
  salePrice: number;
  /** Margem em %, calculada pela API. Read-only. */
  profitMargin: number;
  stockQuantity: number;
  minStock: number;
  unit: ProductUnit;
  isActive: boolean;
  tracksExpiry: boolean;
  /** "YYYY-MM-DD" */
  expiryDate: string | null;
  /** Calculado pela API. Read-only. */
  isExpired: boolean;
  /** Calculado pela API: stockQuantity <= minStock. Read-only. */
  isLowStock: boolean;
  supplierName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductPayload {
  name: string;
  sku: string;
  barcode?: string | null;
  description?: string;
  categoryId?: string | null;
  costPrice: number;
  salePrice: number;
  stockQuantity: number;
  minStock: number;
  unit: ProductUnit;
  isActive?: boolean;
  tracksExpiry: boolean;
  expiryDate?: string | null;
  supplierName?: string;
}

export interface ProductListParams extends PaginationParams {
  search?: string;
  categoryId?: string;
  status?: ProductStatus;
  /** Filtro do backend: apenas produtos com estoque no minimo ou abaixo. */
  lowStock?: boolean;
}
