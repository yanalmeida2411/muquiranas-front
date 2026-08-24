/**
 * Traducao dos enums da API para portugues.
 * O backend nunca envia rotulo traduzido — a responsabilidade e toda daqui.
 */
import type { PaymentMethod, ProductUnit, Role, StockStatus } from "@/types/common";
import type { SaleStatus } from "@/types/sale";
import type { TabStatus, TabType } from "@/types/tab";
import type { StockMovementType } from "@/types/inventory";
import type { ExpenseCategory } from "@/types/expense";
import type { AlertSeverity, AlertType } from "@/types/dashboard";
import type { CashDifferenceKind, CashMovementType, CashRegisterStatus } from "@/types/cash";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Dinheiro",
  PIX: "Pix",
  DEBIT_CARD: "Débito",
  CREDIT_CARD: "Crédito",
  TRANSFER: "Transferência",
  OTHER: "Outro",
};

/** Ordem dos botoes no PDV — do mais usado no bar para o menos usado. */
export const PAYMENT_METHODS: PaymentMethod[] = [
  "CASH",
  "PIX",
  "DEBIT_CARD",
  "CREDIT_CARD",
  "TRANSFER",
  "OTHER",
];

export const SALE_STATUS_LABELS: Record<SaleStatus, string> = {
  PENDING: "Pendente",
  COMPLETED: "Concluída",
  CANCELLED: "Cancelada",
};

export const TAB_STATUS_LABELS: Record<TabStatus, string> = {
  OPEN: "Aberta",
  CLOSED: "Fechada",
  CANCELLED: "Cancelada",
};

export const TAB_TYPE_LABELS: Record<TabType, string> = {
  TABLE: "Mesa",
  NAME: "Nome",
  CARD: "Ficha",
};

export const TAB_TYPES: TabType[] = ["TABLE", "NAME", "CARD"];

export const STOCK_STATUS_LABELS: Record<StockStatus, string> = {
  OK: "Normal",
  LOW: "Estoque baixo",
  OUT: "Sem estoque",
};

export const MOVEMENT_TYPE_LABELS: Record<StockMovementType, string> = {
  ENTRY: "Entrada",
  SALE: "Venda",
  ADJUSTMENT_IN: "Ajuste (entrada)",
  ADJUSTMENT_OUT: "Ajuste (saída)",
  RETURN: "Devolução",
  LOSS: "Perda",
  EXPIRED: "Vencimento",
};

/** Tipos que o operador pode lancar manualmente, na ordem do formulario. */
export const MANUAL_MOVEMENT_TYPES: StockMovementType[] = [
  "ENTRY",
  "ADJUSTMENT_IN",
  "ADJUSTMENT_OUT",
  "LOSS",
  "EXPIRED",
];

const INBOUND_MOVEMENTS: StockMovementType[] = ["ENTRY", "ADJUSTMENT_IN", "RETURN"];

/** true quando o movimento aumenta o estoque — define sinal e cor na tabela. */
export function isInboundMovement(type: StockMovementType): boolean {
  return INBOUND_MOVEMENTS.includes(type);
}

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  SUPPLIES: "Fornecedores",
  RENT: "Aluguel",
  UTILITIES: "Água / Luz / Internet",
  SALARY: "Folha de pagamento",
  MAINTENANCE: "Manutenção",
  MARKETING: "Marketing",
  TAXES: "Impostos",
  OTHER: "Outros",
};

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "SUPPLIES",
  "RENT",
  "UTILITIES",
  "SALARY",
  "MAINTENANCE",
  "MARKETING",
  "TAXES",
  "OTHER",
];

export const UNIT_LABELS: Record<ProductUnit, string> = {
  UN: "Unidade",
  DOSE: "Dose",
  GARRAFA: "Garrafa",
  KG: "Quilo",
  L: "Litro",
  ML: "Mililitro",
  G: "Grama",
  CX: "Caixa",
  PC: "Pacote",
};

/**
 * Ordem do seletor: as unidades de bar primeiro, o resto depois.
 *
 * Tipado como tupla nao-vazia para o schema Zod do produto poder consumir esta
 * lista direto, sem cast. Antes a lista estava duplicada la e as duas versoes
 * divergiram assim que DOSE e GARRAFA entraram.
 */
export const PRODUCT_UNITS: readonly [ProductUnit, ...ProductUnit[]] = [
  "UN",
  "DOSE",
  "GARRAFA",
  "CX",
  "PC",
  "L",
  "ML",
  "KG",
  "G",
];

/** Unidades vendidas por peso ou volume aceitam quantidade fracionada. */
export function allowsFractionalQuantity(unit: ProductUnit): boolean {
  return unit === "KG" || unit === "G" || unit === "L" || unit === "ML";
}

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrador",
  MANAGER: "Gerente",
  FINANCE: "Financeiro",
  CASHIER: "Caixa",
  SELLER: "Vendedor",
};

/**
 * Rotulo de um cargo que pode nao existir mais (ou ainda).
 *
 * A auditoria e o historico guardam o cargo que a pessoa TINHA na epoca, e o
 * backend pode publicar um cargo antes de o front conhece-lo. Nos dois casos o
 * acesso direto ao mapa devolveria `undefined` e a tela mostraria vazio; aqui
 * mostra a constante crua, que ao menos e informacao.
 */
export function roleLabel(role: string | undefined | null): string {
  if (!role) return "—";
  return ROLE_LABELS[role as Role] ?? role;
}

export const ALERT_TYPE_LABELS: Record<AlertType, string> = {
  LOW_STOCK: "Estoque baixo",
  OUT_OF_STOCK: "Sem estoque",
  EXPIRED: "Vencido",
  EXPIRING_SOON: "Vence em breve",
};

export const ALERT_SEVERITY_VARIANT: Record<AlertSeverity, "info" | "warning" | "danger"> = {
  INFO: "info",
  WARNING: "warning",
  CRITICAL: "danger",
};

export const CASH_STATUS_LABELS: Record<CashRegisterStatus, string> = {
  OPEN: "Aberto",
  CLOSED: "Fechado",
  CANCELLED: "Cancelado",
};

export const CASH_MOVEMENT_LABELS: Record<CashMovementType, string> = {
  OPENING: "Abertura",
  SALE: "Venda em dinheiro",
  WITHDRAWAL: "Sangria",
  SUPPLY: "Suprimento",
  REFUND: "Devolução",
  ADJUSTMENT: "Ajuste",
  CLOSING: "Fechamento",
};

/** Tipos que o operador pode lancar pela tela de caixa. */
export const MANUAL_CASH_MOVEMENTS: CashMovementType[] = ["WITHDRAWAL", "SUPPLY", "ADJUSTMENT"];

const CASH_INBOUND: CashMovementType[] = ["SALE", "SUPPLY"];
const CASH_OUTBOUND: CashMovementType[] = ["WITHDRAWAL", "REFUND"];

/**
 * Direcao do lancamento no extrato da gaveta.
 * ADJUSTMENT devolve null porque o sinal esta no proprio valor; OPENING e
 * CLOSING sao marcos do turno, nao fluxo de dinheiro.
 */
export function cashMovementDirection(type: CashMovementType): "in" | "out" | null {
  if (CASH_INBOUND.includes(type)) return "in";
  if (CASH_OUTBOUND.includes(type)) return "out";
  return null;
}

export const CASH_DIFFERENCE_LABELS: Record<CashDifferenceKind, string> = {
  SOBRA: "Sobra",
  FALTA: "Falta",
  FECHAMENTO_EXATO: "Fechamento exato",
};

/** Rotulo padrao quando a venda nao tem cliente vinculado. */
export const UNKNOWN_CUSTOMER = "Cliente não identificado";
