import type { PaginationParams } from "./api";
import type { CustomerSegment } from "./analytics";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;

  /**
   * Agregados de compra, calculados por JOIN no backend e presentes tanto na
   * listagem quanto no detalhe. Sao o que permite ordenar e ler a carteira de
   * clientes sem abrir um por um.
   */
  totalSpent: number;
  salesCount: number;
  lastPurchaseAt: string | null;

  /**
   * Etiqueta de perfil calculada pelo backend a partir do historico real de
   * compras — a MESMA classificacao usada em /analytics/customer-segments, nao
   * uma segunda regra. O frontend so pinta o badge.
   */
  segment: CustomerSegment;
  /** Rotulo em portugues ja resolvido pela API ("VIP", "Frequente"). */
  segmentLabel: string;
  /** Uma linha explicando por que o cliente caiu nesse grupo. */
  segmentReason: string;
  /** Saldo de pontos do Clube. Zero para quem nunca pontuou. */
  loyaltyPoints: number;
}

export interface CustomerPayload {
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  isActive?: boolean;
}

export interface CustomerTopProduct {
  productId: string;
  productName: string;
  quantity: number;
  total: number;
}

export interface CustomerStats {
  customerId: string;
  totalSales: number;
  totalSpent: number;
  averageTicket: number;
  firstPurchaseAt: string | null;
  lastPurchaseAt: string | null;
  topProducts: CustomerTopProduct[];
}

export interface CustomerListParams extends PaginationParams {
  /** Busca por nome, telefone ou e-mail. */
  search?: string;
}
