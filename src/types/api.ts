/**
 * Contratos de transporte da API.
 * Espelha Muquiranas/CONTRACT-API.md secao 1.
 */

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface APIResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

/** Codigos que o front trata de forma especifica. */
export type KnownErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_CREDENTIALS"
  | "UNAUTHORIZED"
  | "TOKEN_EXPIRED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "PRODUCT_NOT_FOUND"
  | "PRODUCT_INACTIVE"
  | "PRODUCT_EXPIRED"
  | "INSUFFICIENT_STOCK"
  | "NEGATIVE_STOCK"
  | "CUSTOMER_NOT_FOUND"
  | "SALE_NOT_FOUND"
  | "SALE_ALREADY_CANCELLED"
  | "DUPLICATE_SKU"
  | "DUPLICATE_BARCODE"
  | "DUPLICATE_CPF"
  | "INVALID_DISCOUNT"
  | "CATEGORY_HAS_PRODUCTS"
  | "TOO_MANY_REQUESTS"
  | "INTERNAL_ERROR"
  /* Nao vem do backend — gerado pelo client quando a rede falha. */
  | "NETWORK_ERROR";

/**
 * Aceita codigos ainda nao catalogados sem quebrar a tipagem:
 * o backend pode introduzir um novo antes do contrato ser atualizado.
 */
export type ErrorCode = KnownErrorCode | (string & {});

export interface DomainErrorBody {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
  timestamp: string;
  requestId: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface DateRangeParams {
  /** "YYYY-MM-DD" */
  startDate?: string;
  /** "YYYY-MM-DD" */
  endDate?: string;
}

export type QueryParams = Record<string, string | number | boolean | null | undefined>;
