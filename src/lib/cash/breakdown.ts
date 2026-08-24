/**
 * Separacao do movimento do caixa por forma de pagamento.
 *
 * A regra do modulo cabe numa frase: DINHEIRO nao e PIX nao e CREDITO nao e
 * DEBITO. So o dinheiro passa pela gaveta e entra na conferencia do
 * fechamento; os outros tres sao valores eletronicos registrados nas vendas.
 * Somar tudo num "total recebido" faria o operador procurar na gaveta um
 * dinheiro que nunca esteve la.
 *
 * Estas funcoes NAO calculam regra de negocio — elas leem o que o backend
 * mandou e resolvem uma unica ambiguidade: a de contrato. O backend pode
 * enviar a separacao de tres jeitos (mapa `salesByMethod`, campos avulsos
 * `pixSales`/`creditSales`/`debitSales`, ou nada ainda, so o agregado legado
 * `cardSales`/`otherSales`). Aqui isso vira uma forma so, e o que o backend
 * ainda nao separa vira `null` — que a tela mostra como "—". Zero seria
 * mentira: "nao recebi nada em Pix" e "nao sei quanto foi em Pix" sao coisas
 * diferentes na hora de conferir o dia.
 */
import type { CashRegisterTotals } from "@/types/cash";
import type { PaymentMethod } from "@/types/common";
import { PAYMENT_METHOD_LABELS } from "@/lib/utils/labels";
import { roundMoney } from "@/lib/utils/currency";

/** As quatro formas que o caixa acompanha separadamente, na ordem da tela. */
export const CASH_BREAKDOWN_METHODS: readonly PaymentMethod[] = [
  "CASH",
  "PIX",
  "CREDIT_CARD",
  "DEBIT_CARD",
];

export interface CashMethodTotal {
  method: PaymentMethod;
  label: string;
  /** `null` quando o backend ainda nao separa esta forma. */
  amount: number | null;
  /** Quantidade de vendas nesta forma; `null` quando o backend nao envia. */
  count: number | null;
  /** true so para DINHEIRO — o unico que entra na conferencia da gaveta. */
  isPhysical: boolean;
}

export interface CashBreakdown {
  /** As quatro formas principais, sempre nesta ordem e sempre presentes. */
  methods: CashMethodTotal[];
  /** Transferencia e "outros" — so aparecem quando houve movimento. */
  extras: CashMethodTotal[];
  cash: number;
  pix: number | null;
  credit: number | null;
  debit: number | null;
  /** Credito + debito. Cai no agregado legado quando os dois nao vem separados. */
  card: number | null;
  transfer: number | null;
  other: number | null;
  /** Tudo que NAO e dinheiro fisico: total − dinheiro. */
  electronic: number;
  /** Soma de todas as formas de pagamento. */
  total: number;
  salesCount: number;
  /** false quando o backend ainda nao manda Pix/credito/debito separados. */
  isDetailed: boolean;
}

function pickAmount(
  byMethod: Partial<Record<PaymentMethod, number>> | undefined,
  method: PaymentMethod,
  flat: number | undefined,
): number | null {
  const mapped = byMethod?.[method];
  if (typeof mapped === "number") return mapped;
  return typeof flat === "number" ? flat : null;
}

function pickCount(
  counts: Partial<Record<PaymentMethod, number>> | undefined,
  method: PaymentMethod,
): number | null {
  const value = counts?.[method];
  return typeof value === "number" ? value : null;
}

function entry(
  method: PaymentMethod,
  amount: number | null,
  count: number | null,
): CashMethodTotal {
  return {
    method,
    label: PAYMENT_METHOD_LABELS[method],
    amount,
    count,
    isPhysical: method === "CASH",
  };
}

/**
 * Le os totais do turno e devolve a separacao por forma de pagamento.
 *
 * Aceita `null` porque o backend so preenche `totals` em algumas respostas —
 * um caixa recem-aberto numa listagem pode chegar sem eles, e a tela precisa
 * renderizar zeros em vez de quebrar.
 */
export function cashBreakdown(totals: CashRegisterTotals | null | undefined): CashBreakdown {
  const byMethod = totals?.salesByMethod;
  const counts = totals?.salesCountByMethod;

  const cash = pickAmount(byMethod, "CASH", totals?.cashSales) ?? 0;
  const pix = pickAmount(byMethod, "PIX", totals?.pixSales);
  const credit = pickAmount(byMethod, "CREDIT_CARD", totals?.creditSales);
  const debit = pickAmount(byMethod, "DEBIT_CARD", totals?.debitSales);
  const transfer = pickAmount(byMethod, "TRANSFER", totals?.transferSales);
  const rawOther = pickAmount(byMethod, "OTHER", totals?.otherSales);

  // Detalhado = as tres formas eletronicas principais vieram separadas. Com
  // duas de tres nao da para exibir a conferencia sem induzir a erro.
  const isDetailed = pix !== null && credit !== null && debit !== null;

  const card =
    credit !== null && debit !== null
      ? roundMoney(credit + debit)
      : typeof totals?.cardSales === "number"
        ? totals.cardSales
        : null;

  // Sem a separacao, `otherSales` e um balde misto (Pix + transferencia +
  // outros) e nao pode ser rotulado como "Outros" na tela.
  const other = isDetailed ? rawOther : null;

  const total =
    typeof totals?.totalSales === "number"
      ? totals.totalSales
      : isDetailed
        ? roundMoney(cash + pix + credit + debit + (transfer ?? 0) + (rawOther ?? 0))
        : roundMoney(cash + (totals?.cardSales ?? 0) + (rawOther ?? 0));

  const methods = [
    entry("CASH", cash, pickCount(counts, "CASH")),
    entry("PIX", pix, pickCount(counts, "PIX")),
    entry("CREDIT_CARD", credit, pickCount(counts, "CREDIT_CARD")),
    entry("DEBIT_CARD", debit, pickCount(counts, "DEBIT_CARD")),
  ];

  const extras: CashMethodTotal[] = [];
  if (transfer) extras.push(entry("TRANSFER", transfer, pickCount(counts, "TRANSFER")));
  if (other) extras.push(entry("OTHER", other, pickCount(counts, "OTHER")));

  return {
    methods,
    extras,
    cash,
    pix,
    credit,
    debit,
    card,
    transfer,
    other,
    electronic: roundMoney(total - cash),
    total,
    salesCount: totals?.salesCount ?? 0,
    isDetailed,
  };
}

/**
 * Soma varias separacoes numa so — o rodape do historico administrativo
 * ("quanto entrou em Pix nestes turnos?").
 *
 * Uma forma so vira numero se TODOS os turnos souberem informa-la. Basta um
 * turno sem a separacao para o resultado daquela forma virar `null`: somar o
 * que se sabe e apresentar como total do periodo esconderia justamente o
 * turno que faltou.
 */
export function aggregateCashBreakdowns(
  items: readonly (CashRegisterTotals | null | undefined)[],
): CashBreakdown {
  const breakdowns = items.map(cashBreakdown);

  const sumOf = (read: (item: CashBreakdown) => number | null): number | null => {
    let acc = 0;
    for (const item of breakdowns) {
      const value = read(item);
      if (value === null) return null;
      acc += value;
    }
    return roundMoney(acc);
  };

  const sumCounts = (method: PaymentMethod): number | null => {
    let acc = 0;
    for (const item of breakdowns) {
      const found = [...item.methods, ...item.extras].find((row) => row.method === method);
      if (!found || found.count === null) return null;
      acc += found.count;
    }
    return acc;
  };

  const cash = sumOf((item) => item.cash) ?? 0;
  const pix = sumOf((item) => item.pix);
  const credit = sumOf((item) => item.credit);
  const debit = sumOf((item) => item.debit);
  const card = sumOf((item) => item.card);
  const transfer = sumOf((item) => item.transfer);
  const other = sumOf((item) => item.other);
  const total = sumOf((item) => item.total) ?? 0;

  const methods = [
    entry("CASH", cash, sumCounts("CASH")),
    entry("PIX", pix, sumCounts("PIX")),
    entry("CREDIT_CARD", credit, sumCounts("CREDIT_CARD")),
    entry("DEBIT_CARD", debit, sumCounts("DEBIT_CARD")),
  ];

  const extras: CashMethodTotal[] = [];
  if (transfer) extras.push(entry("TRANSFER", transfer, sumCounts("TRANSFER")));
  if (other) extras.push(entry("OTHER", other, sumCounts("OTHER")));

  return {
    methods,
    extras,
    cash,
    pix,
    credit,
    debit,
    card,
    transfer,
    other,
    electronic: roundMoney(total - cash),
    total,
    salesCount: breakdowns.reduce((acc, item) => acc + item.salesCount, 0),
    isDetailed: breakdowns.every((item) => item.isDetailed),
  };
}

/**
 * Soma as vendas de uma lista por forma de pagamento.
 *
 * Usado apenas no detalhamento, onde as vendas do turno estao na tela: serve
 * para o ADMIN conferir a soma que o backend mandou contra as linhas que ele
 * esta vendo. Nao substitui `totals` — a autoridade dos numeros continua sendo
 * o backend, que enxerga o turno inteiro e nao so a pagina carregada.
 */
export function sumSalesByMethod<T extends { paymentMethod: PaymentMethod; total: number }>(
  sales: readonly T[],
): Record<PaymentMethod, number> {
  const acc: Record<PaymentMethod, number> = {
    CASH: 0,
    PIX: 0,
    CREDIT_CARD: 0,
    DEBIT_CARD: 0,
    TRANSFER: 0,
    OTHER: 0,
  };
  for (const sale of sales) {
    acc[sale.paymentMethod] = roundMoney(acc[sale.paymentMethod] + sale.total);
  }
  return acc;
}
