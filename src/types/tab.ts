/**
 * COMANDAS.
 *
 * Especificacao em Muquiranas/CONTRACT-DELTA-COMANDAS.md, implementada pelo
 * backend sem divergencias. As rotas de transferencia e divisao vieram depois,
 * documentadas na secao 3 do CONTRACT-DELTA-BACKEND.md.
 */
import type { PaginationParams } from "./api";
import type { DiscountType, EntityRef, PaymentMethod } from "./common";
import type { Sale } from "./sale";

export type TabStatus = "OPEN" | "CLOSED" | "CANCELLED";
/** TABLE = mesa, NAME = nome do cliente, CARD = ficha numerada. */
export type TabType = "TABLE" | "NAME" | "CARD";

export interface TabItem {
  id: string;
  tabId: string;
  productId: string;
  /** Snapshot no lancamento. */
  productName: string;
  productSku: string;
  unitPrice: number;
  quantity: number;
  discount: number;
  discountType: DiscountType;
  discountAmount: number;
  subtotal: number;
  addedByUserId: string;
  createdAt: string;
}

export interface Tab {
  id: string;
  tabNumber: number;
  label: string;
  type: TabType;
  customerId: string | null;
  customer: EntityRef | null;
  openedByUserId: string;
  status: TabStatus;
  /** Vazio nas listagens; preenchido em GET /tabs/:id. */
  items: TabItem[];
  itemCount: number;
  subtotal: number;
  discount: number;
  discountType: DiscountType;
  discountAmount: number;
  serviceFee: number;
  total: number;
  notes: string;
  saleId: string | null;
  saleNumber: number | null;
  openedAt: string;
  closedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  updatedAt: string;
}

export interface OpenTabPayload {
  label: string;
  type: TabType;
  customerId?: string | null;
  notes?: string;
}

export interface UpdateTabPayload {
  label?: string;
  type?: TabType;
  customerId?: string | null;
  notes?: string;
}

export interface AddTabItemPayload {
  productId: string;
  quantity: number;
  discount?: number;
  discountType?: DiscountType;
}

export interface UpdateTabItemPayload {
  quantity?: number;
  discount?: number;
  discountType?: DiscountType;
}

export interface CloseTabPayload {
  paymentMethod: PaymentMethod;
  discount?: number;
  discountType?: DiscountType;
  /** Percentual (ex: 10 = 10%); o backend converte em reais. */
  serviceFeePercent?: number;
  customerId?: string | null;
  notes?: string;
}

export interface CloseTabResult {
  tab: Tab;
  sale: Sale;
}

export interface TabSummaryEntry {
  id: string;
  tabNumber: number;
  label: string;
  type: TabType;
  itemCount: number;
  total: number;
  openedAt: string;
}

export interface TabSummary {
  openCount: number;
  openTotal: number;
  oldestOpenedAt: string | null;
  tabs: TabSummaryEntry[];
}

/**
 * Transferencia de item entre comandas.
 * Sem `quantity`, move a linha inteira. Nao mexe no estoque: o produto ja saiu
 * da geladeira no lancamento, so muda de conta.
 */
export interface TransferTabItemPayload {
  targetTabId: string;
  quantity?: number;
}

export type SplitMode = "EQUAL" | "BY_ITEM";

export interface SplitShareInput {
  name: string;
  items: Array<{ itemId: string; quantity: number }>;
}

export type SplitPayload =
  { mode: "EQUAL"; people: number } | { mode: "BY_ITEM"; shares: SplitShareInput[] };

export interface SplitShare {
  name: string;
  /** Vazio no modo EQUAL. */
  items: TabItem[];
  subtotal: number;
  /** Taxa rateada na proporcao do consumo. */
  serviceFee: number;
  total: number;
}

/**
 * Resultado do calculo da divisao.
 * NAO altera a comanda — e so o numero para a tela mostrar e o garcom cobrar.
 */
export interface SplitResult {
  tabId: string;
  mode: SplitMode;
  total: number;
  shares: SplitShare[];
  /** Centavo que sobra na divisao igual; vai para a primeira pessoa. */
  remainder: number;
}

export interface TabListParams extends PaginationParams {
  status?: TabStatus;
  type?: TabType;
  search?: string;
}
