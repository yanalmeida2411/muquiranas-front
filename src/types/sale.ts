import type { DateRangeParams, PaginationParams } from "./api";
import type { DiscountType, PaymentMethod } from "./common";
import type { UserRef } from "./user";

export type SaleStatus = "PENDING" | "COMPLETED" | "CANCELLED";

/** COUNTER = venda direta de balcao; TAB = fechamento de comanda. */
export type SaleOrigin = "COUNTER" | "TAB";

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  /** Snapshot no momento da venda — pode divergir do produto atual. */
  productName: string;
  productSku: string;
  unitPrice: number;
  quantity: number;
  discount: number;
  discountType: DiscountType;
  /** Valor absoluto do desconto aplicado. */
  discountAmount: number;
  /** (unitPrice * quantity) - discountAmount */
  subtotal: number;
  createdAt: string;
}

export interface SaleCustomerRef {
  id: string;
  name: string;
  phone: string;
}

/**
 * Um cliente que consumiu uma venda compartilhada.
 *
 * A venda continua sendo UMA venda: `participants` existe para o Clube saber
 * entre quantas pessoas dividir os pontos. Vazio em venda normal.
 */
export interface SaleParticipant {
  customerId: string;
  customerName: string;
  phone: string;
  /**
   * A parcela de pontos deste participante NESTA venda, congelada no rateio
   * pelo backend. A soma nunca passa dos pontos que a venda gerou.
   */
  pointsEarned: number;
  /** Quem paga e aparece no cupom. */
  isPrimary: boolean;
}

export interface Sale {
  id: string;
  saleNumber: number;
  customerId: string | null;
  /** null = Cliente Desconhecido. */
  customer: SaleCustomerRef | null;
  userId: string;
  user: UserRef;
  /** Vazio nas listagens; preenchido em GET /sales/:id e no POST. */
  items: SaleItem[];
  /** Vazio em venda normal; 2+ linhas em venda compartilhada. */
  participants: SaleParticipant[];
  subtotal: number;
  discount: number;
  discountType: DiscountType;
  discountAmount: number;
  /** subtotal - discountAmount */
  total: number;
  paymentMethod: PaymentMethod;
  notes: string;
  status: SaleStatus;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;

  /** De onde a venda nasceu: balcao ou fechamento de comanda. */
  origin: SaleOrigin;
  /** Comanda que originou a venda; null em venda de balcao. */
  tabId: string | null;
  /** Snapshot do rotulo da comanda ("Mesa 5") — sobrevive ao rename. */
  tabLabel: string | null;
  /** Taxa de servico em R$; 0 em venda de balcao. */
  serviceFee: number;
  /** Turno de caixa em que a venda entrou; null se nao havia caixa aberto. */
  cashRegisterId: string | null;
}

export interface CreateSaleItemPayload {
  productId: string;
  quantity: number;
  discount?: number;
  discountType?: DiscountType;
}

/**
 * O front NAO envia precos. A API resolve o salePrice atual de cada produto,
 * grava o snapshot e e a unica autoridade sobre os totais.
 */
export interface CreateSalePayload {
  customerId?: string | null;
  /**
   * Clientes que dividem a venda — combo, kit churrasco, porcao para a mesa.
   *
   * Opcional: sem ele a venda de balcao funciona exatamente como sempre. O
   * `customerId` entra na lista automaticamente no backend, entao aqui vao so
   * os acompanhantes. Os pontos sao DIVIDIDOS entre todos, nunca duplicados.
   */
  participantIds?: string[];
  items: CreateSaleItemPayload[];
  discount?: number;
  discountType?: DiscountType;
  paymentMethod: PaymentMethod;
  notes?: string;
  /**
   * Chave de idempotencia: um uuid v4 por TENTATIVA de venda.
   *
   * Existe porque bar tem internet ruim. Se a requisicao sair, o servidor
   * gravar e a resposta se perder, o retry chega com a mesma chave e o backend
   * devolve a venda original (HTTP 200) em vez de cobrar o cliente duas vezes.
   * A chave so muda quando o carrinho muda — ver `pdvStore.saleAttemptKey`.
   */
  idempotencyKey?: string;
}

export interface SaleListParams extends PaginationParams, DateRangeParams {
  customerId?: string;
  productId?: string;
  paymentMethod?: PaymentMethod;
  status?: SaleStatus;
  saleNumber?: number;
  origin?: SaleOrigin;
  /**
   * Vendas de um turno de caixa. Usado no detalhamento do caixa.
   *
   * O front NAO confia so neste filtro: como o backend pode ainda ignorar o
   * parametro, a tela refiltra por `sale.cashRegisterId` antes de exibir. Ver
   * `useCashRegisterSales`.
   */
  cashRegisterId?: string;
}
