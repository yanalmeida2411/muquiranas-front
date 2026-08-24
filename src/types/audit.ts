import type { DateRangeParams, PaginationParams } from "./api";

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  /**
   * Acao em UPPER_SNAKE, ex: "SALE_CREATED".
   * Deliberadamente `string` e nao uniao fechada: o backend ganha acoes novas a
   * cada modulo, e uma uniao fechada faria a tela quebrar em vez de mostrar a
   * acao nova. Ver `auditActionLabel`, que traduz o que conhece e degrada bem
   * no que nao conhece.
   */
  action: string;
  /** Entidade afetada, ex: "Sale", "Product", "CashRegister". */
  entity: string;
  entityId: string;
  description: string;
  ipAddress: string;
  createdAt: string;
}

export interface AuditListParams extends PaginationParams, DateRangeParams {
  userId?: string;
  entity?: string;
  action?: string;
}
