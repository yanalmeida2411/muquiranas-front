/**
 * Comparacao de periodos.
 *
 * O QUE ESTAVA ERRADO
 * -------------------
 * O painel de comparacao chamava `/analytics/comparison?mode=MONTH_PREVIOUS` e
 * mais nada. O `mode` carrega a janela dentro do proprio nome ("este mes x
 * anterior"), entao o filtro de periodo da tela — o mesmo que manda na projecao
 * logo acima, nos graficos e nos cartoes do topo — era simplesmente ignorado.
 *
 * Na pratica: o administrador selecionava 01/08 a 15/08, lia "Projecao do
 * periodo" para 01/08–15/08 e, dois centimetros abaixo, uma comparacao de
 * agosto inteiro contra julho inteiro. Dois numeros de periodos diferentes,
 * lado a lado, sem nada dizendo que eram de periodos diferentes. Nao era um
 * arredondamento errado: era a pergunta errada sendo respondida.
 *
 * O QUE PASSA A VALER
 * -------------------
 * A comparacao ganha dois modos que respeitam a selecao da tela, calculados
 * aqui a partir de `GET /analytics/overview` — o mesmo endpoint agregado que os
 * cartoes do topo usam, chamado uma vez para cada janela:
 *
 * - `SELECTED_PREVIOUS` — o periodo selecionado contra a janela imediatamente
 *   anterior, de MESMA DURACAO;
 * - `SELECTED_CUSTOM`   — o periodo selecionado contra outro periodo escolhido
 *   a dedo (01/08–15/08 contra 16/08–30/08, por exemplo).
 *
 * Os modos antigos (`MONTH_PREVIOUS` e companhia) continuam existindo e
 * continuam vindo do backend: eles sao janelas de calendario, e o backend
 * conhece o calendario do bar melhor do que o navegador.
 *
 * POR QUE A ARITMETICA MORA AQUI, E NAO NO COMPONENTE
 * ---------------------------------------------------
 * Nada nestas funcoes agrega venda: elas recebem dois agregados prontos e
 * calculam a diferenca entre eles. Isso e aritmetica de duas casas, e e
 * exatamente o tipo de coisa que precisa de teste — virada de mes, virada de
 * ano, janelas de tamanhos diferentes, periodo sem venda nenhuma. Ver
 * `comparison.test.ts`.
 */
import type { AnalyticsOverview, Comparison, MetricComparison, Period } from "@/types/analytics";

/** Modos calculados no front, a partir do periodo selecionado na tela. */
export const SELECTED_PREVIOUS = "SELECTED_PREVIOUS";
export const SELECTED_CUSTOM = "SELECTED_CUSTOM";

export function isDerivedMode(mode: string): boolean {
  return mode === SELECTED_PREVIOUS || mode === SELECTED_CUSTOM;
}

/** Uma janela fechada, em datas puras. */
export interface Window {
  startDate: string;
  endDate: string;
}

export function isCompleteWindow(
  window: { startDate?: string; endDate?: string } | null | undefined,
): window is Window {
  return Boolean(window?.startDate && window?.endDate);
}

/**
 * Aritmetica de data PURA — sem `Date` local, sem fuso.
 *
 * Uma data YYYY-MM-DD nao tem hora, entao converter para `Date` so para somar
 * dias introduz um problema que nao existia: `new Date("2026-08-01")` e
 * meia-noite UTC, que em Sao Paulo e 31/07 as 21h. Somar dias assim faz a
 * janela anterior comecar um dia cedo — e o erro so aparece em algumas horas do
 * dia, que e a pior maneira de um bug de relatorio aparecer.
 *
 * `Date.UTC` e usado como calculadora de calendario (ele conhece ano bissexto e
 * o tamanho de cada mes), nunca como instante no tempo.
 */
function toEpochDay(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, (month ?? 1) - 1, day ?? 1) / 86_400_000;
}

function fromEpochDay(epochDay: number): string {
  const date = new Date(epochDay * 86_400_000);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Dias da janela, contando as duas pontas. 01/08–01/08 e um dia. */
export function windowLength(window: Window): number {
  return toEpochDay(window.endDate) - toEpochDay(window.startDate) + 1;
}

/**
 * A janela imediatamente anterior, de mesma duracao.
 *
 * "Mesma duracao", e nao "mesmo mes anterior": comparar 15 dias com 31 dias
 * daria uma queda de 50% inventada pelo calendario. Quem quer mes contra mes
 * usa `MONTH_PREVIOUS`, que e uma pergunta diferente e continua disponivel.
 */
export function previousWindow(window: Window): Window {
  const length = windowLength(window);
  const end = toEpochDay(window.startDate) - 1;
  return { startDate: fromEpochDay(end - length + 1), endDate: fromEpochDay(end) };
}

/**
 * Compara duas medidas.
 *
 * `changePercent` fica em 0 quando nao ha base de comparacao (periodo anterior
 * zerado). Nao e "nao mudou": e "nao da para expressar em porcentagem" —
 * dividir por zero nao produz 100%, produz nada. Quem exibe usa
 * `describeChange` para dizer "novo" em vez de imprimir um numero inventado.
 */
export function metricComparison(current: number, previous: number): MetricComparison {
  const change = current - previous;
  return {
    current,
    previous,
    change,
    changePercent: previous === 0 ? 0 : (change / previous) * 100,
  };
}

export type ChangeKind = "up" | "down" | "flat" | "new" | "gone" | "empty";

export interface ChangeDescription {
  kind: ChangeKind;
  /** null quando nao ha porcentagem que faca sentido. */
  percent: number | null;
}

/**
 * Como apresentar a variacao.
 *
 * Os tres casos que uma porcentagem sozinha nao cobre, e que apareciam como
 * "0,0%" na tela — indistinguiveis de "nao mudou nada":
 *
 * - antes zero, agora algo  -> `new`   ("novo", nao "+0%")
 * - antes algo, agora zero  -> `gone`  (queda total)
 * - zero nos dois           -> `empty` (nao houve movimento em nenhum dos dois)
 */
export function describeChange(metric: MetricComparison): ChangeDescription {
  if (metric.previous === 0 && metric.current === 0) return { kind: "empty", percent: null };
  if (metric.previous === 0) return { kind: "new", percent: null };
  if (metric.current === 0) return { kind: "gone", percent: metric.changePercent };
  if (metric.change > 0) return { kind: "up", percent: metric.changePercent };
  if (metric.change < 0) return { kind: "down", percent: metric.changePercent };
  return { kind: "flat", percent: 0 };
}

function period(window: Window): Period {
  return { startDate: window.startDate, endDate: window.endDate };
}

/**
 * Monta a comparacao a partir de dois agregados ja prontos.
 *
 * Cada `AnalyticsOverview` cobre exatamente a janela pedida — quem agrega e o
 * banco, com o fuso do bar aplicado la. O front so subtrai.
 */
export function buildComparison(
  mode: string,
  current: { window: Window; overview: AnalyticsOverview },
  previous: { window: Window; overview: AnalyticsOverview },
): Comparison {
  return {
    mode,
    currentPeriod: period(current.window),
    previousPeriod: period(previous.window),
    revenue: metricComparison(current.overview.revenue, previous.overview.revenue),
    profit: metricComparison(current.overview.profit, previous.overview.profit),
    averageTicket: metricComparison(
      current.overview.averageTicket,
      previous.overview.averageTicket,
    ),
    salesCount: metricComparison(current.overview.salesCount, previous.overview.salesCount),
    customers: metricComparison(current.overview.customerCount, previous.overview.customerCount),
    itemsSold: metricComparison(current.overview.itemsSold, previous.overview.itemsSold),
  };
}

/**
 * Aviso de janelas de tamanhos diferentes.
 *
 * Comparar 15 dias com 31 e legitimo — as vezes e exatamente o que se quer —
 * mas a variacao percentual deixa de ser sobre desempenho e passa a ser sobre
 * calendario. A tela precisa dizer isso; escondido, o numero mente.
 */
export function lengthMismatch(current: Window, previous: Window): number | null {
  const a = windowLength(current);
  const b = windowLength(previous);
  return a === b ? null : b;
}
