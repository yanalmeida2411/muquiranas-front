/**
 * CAIXA (turno de operacao).
 *
 * Tipado contra `internal/application/dto/cash.go` do backend.
 * Convencao do contrato: dinheiro e `number` em reais, datas RFC3339 em UTC.
 */
import type { DateRangeParams, PaginationParams } from "./api";
import type { PaymentMethod } from "./common";
import type { UserRef } from "./user";

export type CashRegisterStatus = "OPEN" | "CLOSED" | "CANCELLED";

/**
 * Tipos de lancamento na gaveta.
 *
 * So dinheiro passa por aqui. Cartao e Pix nao entram na gaveta, entao nao
 * participam da conferencia — se entrassem, o valor esperado nunca bateria
 * com o que o operador conta na mao.
 */
export type CashMovementType =
  "OPENING" | "SALE" | "WITHDRAWAL" | "SUPPLY" | "REFUND" | "ADJUSTMENT" | "CLOSING";

/** Os tres lancamentos que o operador pode fazer na mao. */
export type ManualCashMovementType = "WITHDRAWAL" | "SUPPLY" | "ADJUSTMENT";

/** Como a conferencia do fechamento terminou. */
export type CashDifferenceKind = "SOBRA" | "FALTA" | "FECHAMENTO_EXATO";

export interface CashMovement {
  id: string;
  cashRegisterId: string;
  type: CashMovementType;
  /** Sempre positivo — a direcao esta no `type`. */
  amount: number;
  /**
   * O mesmo valor ja com sinal, calculado pelo backend.
   * Usar este em vez de deduzir o sinal pelo tipo: assim front e backend nao
   * podem discordar sobre o que soma e o que subtrai.
   */
  signedAmount: number;
  /** Saldo da gaveta depois deste lancamento. */
  balanceAfter: number;
  reason: string;
  userId: string;
  user: UserRef | null;
  /** Venda que originou o lancamento; null nos lancamentos manuais. */
  saleId: string | null;
  createdAt: string;
}

/**
 * Consolidado do turno.
 *
 * Vem calculado do backend porque nenhum destes numeros e coluna: sao somas
 * das movimentacoes. Calcular no front exigiria baixar o extrato inteiro.
 */
export interface CashRegisterTotals {
  openingAmount: number;
  /** Vendas em DINHEIRO. As unicas que entram na conferencia. */
  cashSales: number;

  /*
   * Separacao por forma de pagamento.
   *
   * Dinheiro, Pix, credito e debito NAO podem ser somados num balde so: o
   * primeiro esta na gaveta e os outros tres estao na maquininha e na conta.
   * Os campos abaixo sao opcionais porque o backend pode ainda nao envia-los —
   * enquanto isso `cardSales`/`otherSales` seguem valendo como agregado legado
   * e a tela mostra "—" no que nao souber, em vez de inventar zero.
   * Ver `src/lib/cash/breakdown.ts` e CONTRACT-DELTA-CAIXA.md.
   */
  pixSales?: number;
  creditSales?: number;
  debitSales?: number;
  transferSales?: number;
  /**
   * Agregado legado: credito + debito. Continua sendo enviado por
   * compatibilidade; quando `creditSales`/`debitSales` chegam, eles mandam.
   */
  cardSales: number;
  /**
   * Sem a separacao acima este campo e um balde misto (Pix + transferencia +
   * outros). Com ela, passa a significar apenas OTHER.
   */
  otherSales: number;
  /** Soma de TODAS as formas de pagamento do turno. */
  totalSales?: number;
  /**
   * Forma alternativa (e preferida) de mandar a separacao: um mapa por forma
   * de pagamento. Quando presente, tem prioridade sobre os campos avulsos.
   */
  salesByMethod?: Partial<Record<PaymentMethod, number>>;
  /** Quantidade de vendas por forma de pagamento. */
  salesCountByMethod?: Partial<Record<PaymentMethod, number>>;

  salesCount: number;
  withdrawals: number;
  supplies: number;
  refunds: number;
  adjustments: number;
  /**
   * openingAmount + cashSales + supplies − withdrawals − refunds + adjustments
   *
   * So DINHEIRO entra aqui. Pix e cartao nunca aumentam o esperado na gaveta.
   */
  expectedAmount: number;
}

export interface CashRegister {
  id: string;
  registerNumber: number;
  userId: string;
  user: UserRef | null;
  status: CashRegisterStatus;
  openingAmount: number;
  openedAt: string;
  closedAt: string | null;
  closedBy: UserRef | null;
  /**
   * Congelados no fechamento. Enquanto o caixa esta aberto vem null — o valor
   * esperado do momento esta em `totals.expectedAmount`.
   */
  expectedAmount: number | null;
  countedAmount: number | null;
  /** countedAmount − expectedAmount. Positivo = sobra, negativo = falta. */
  difference: number | null;
  differenceKind: CashDifferenceKind | null;
  notes: string;
  closingNotes: string;
  totals: CashRegisterTotals | null;
  /** Vazio nas listagens; preenchido em GET /cash-registers/:id. */
  movements: CashMovement[];
  createdAt: string;
  updatedAt: string;
}

/** Alimenta o card "como está o caixa" do dashboard. */
export interface CashSummary {
  hasOpenRegister: boolean;
  openCount: number;
  current: CashRegister | null;
  /** Dinheiro na gaveta agora. */
  currentBalance: number;
}

export interface OpenCashRegisterPayload {
  openingAmount: number;
  notes?: string;
}

/**
 * Sangria, suprimento e ajuste compartilham um endpoint so, discriminado pelo
 * `type` — e assim que o backend modelou o request.
 * `amount` e sempre positivo, exceto em ADJUSTMENT, que aceita negativo.
 */
export interface CashMovementPayload {
  type: ManualCashMovementType;
  amount: number;
  reason: string;
}

export interface CloseCashRegisterPayload {
  /** O que o operador realmente contou na gaveta. */
  countedAmount: number;
  notes?: string;
}

export interface CashRegisterListParams extends PaginationParams, DateRangeParams {
  status?: CashRegisterStatus;
  userId?: string;
}

/** Vendas de um turno especifico — alimenta o detalhamento do caixa. */
export interface CashRegisterSalesParams extends PaginationParams {
  paymentMethod?: PaymentMethod;
}

export interface CashMovementListParams extends PaginationParams {
  type?: CashMovementType;
}
