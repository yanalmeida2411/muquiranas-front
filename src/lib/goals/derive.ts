/**
 * Metas: o que a tela consegue responder com os dados que o sistema JA tem.
 *
 * O backend entrega `GET /goals/current` — o progresso das metas que cobrem
 * HOJE. Isso resolve "estou no ritmo?", mas nao resolve o historico: uma meta
 * de agosto, em setembro, some do `current` e a tela ficaria sem saber se ela
 * bateu ou nao.
 *
 * O dado para responder isso ja existe e e real: `GET /analytics/overview` com
 * a janela da meta devolve faturamento, lucro e quantidade de vendas daquele
 * periodo — exatamente as tres metricas que uma meta pode ter. O front nao
 * soma venda nenhuma: ele pega o agregado pronto da janela e compara com o
 * alvo. Nada aqui e inventado; sem overview, a meta aparece sem resultado, e
 * nao com numero de enfeite.
 *
 * O encerramento MANUAL (o admin declarando "bateu" ou "nao bateu") e a unica
 * parte que nao da para derivar: precisa de persistencia. Quando ele existe, ele
 * VENCE o calculo automatico — foi uma decisao humana sobre um caso que a
 * aritmetica nao enxerga ("o cliente cancelou o evento, a meta nao valia").
 *
 * As funcoes sao puras de proposito: e o unico jeito de testar a aritmetica sem
 * subir React nem servidor.
 */
import type { AnalyticsOverview } from "@/types/analytics";
import type {
  Goal,
  GoalMetric,
  GoalOutcome,
  GoalOutcomeSource,
  GoalProgress,
  GoalStatus,
} from "@/types/goal";
import { GOAL_METRIC_LABELS, GOAL_PERIOD_LABELS, GOAL_STATUS_LABELS } from "@/lib/utils/analytics";

/** Qual campo do overview responde por cada metrica. */
export function realizedFromOverview(
  overview: AnalyticsOverview | undefined,
  metric: GoalMetric,
): number | null {
  if (!overview) return null;
  switch (metric) {
    case "REVENUE":
      return overview.revenue;
    case "PROFIT":
      return overview.profit;
    case "SALES_COUNT":
      return overview.salesCount;
  }
}

/**
 * Como a meta se chama na tela.
 *
 * Meta antiga nao tem nome — ela nasceu identificada por "faturamento mensal".
 * Em vez de mostrar um titulo vazio, a tela reconstroi esse mesmo rotulo.
 */
export function goalDisplayName(goal: Goal): string {
  const name = goal.name?.trim();
  if (name) return name;
  if (goal.period === "CUSTOM") return GOAL_METRIC_LABELS[goal.metric];
  return `${GOAL_METRIC_LABELS[goal.metric]} · ${GOAL_PERIOD_LABELS[goal.period].toLowerCase()}`;
}

/** Percentual do alvo já alcançado. Alvo zero nao existe (o schema barra). */
export function percentOf(current: number, target: number): number {
  if (target <= 0) return 0;
  return (current / target) * 100;
}

/**
 * A janela ainda esta aberta em `today`?
 *
 * Comparacao de string YYYY-MM-DD, que e ordenavel por natureza e nao passa por
 * fuso: `endDate` e uma data pura, e transformar em Date so para comparar
 * abriria a porta para o classico "dia 31 as 21h em Sao Paulo vira dia 1 em
 * UTC" — que fecharia a meta um dia antes da hora.
 */
export function isWindowOpen(goal: Goal, today: string): boolean {
  return goal.endDate >= today;
}

export interface GoalResolution {
  /** null enquanto a janela esta aberta e o alvo nao foi alcancado. */
  outcome: GoalOutcome | null;
  source: GoalOutcomeSource | null;
  /** Realizado considerado — do encerramento, quando ha, senao do overview. */
  value: number | null;
  percent: number | null;
  /** Data do encerramento, quando houve. */
  at: string | null;
  notes: string;
}

/**
 * Decide se a meta bateu.
 *
 * Ordem: encerramento manual primeiro (foi decisao de gente), depois a
 * aritmetica. Automaticamente, uma meta so vira ATINGIDA quando o realizado
 * alcanca o alvo, e so vira NAO ATINGIDA quando a janela FECHOU sem alcancar —
 * antes disso ela esta em andamento, por mais atrasada que pareca.
 */
export function resolveGoal(goal: Goal, realized: number | null, today: string): GoalResolution {
  if (goal.outcome) {
    const value = goal.outcomeValue ?? realized;
    return {
      outcome: goal.outcome,
      source: goal.outcomeSource ?? "MANUAL",
      value: value ?? null,
      percent: value === null || value === undefined ? null : percentOf(value, goal.targetValue),
      at: goal.outcomeAt ?? null,
      notes: goal.outcomeNotes ?? "",
    };
  }

  const percent = realized === null ? null : percentOf(realized, goal.targetValue);
  const open = isWindowOpen(goal, today);

  if (realized !== null && realized >= goal.targetValue) {
    return {
      outcome: "ACHIEVED",
      source: "AUTOMATIC",
      value: realized,
      percent,
      // Sem encerramento gravado nao ha data de conclusao: dizer que foi "hoje"
      // seria inventar. O ultimo dia da janela e o mais proximo da verdade
      // quando ela ja fechou; com a janela aberta, nao ha data ainda.
      at: open ? null : goal.endDate,
      notes: "",
    };
  }

  if (!open) {
    return {
      outcome: "MISSED",
      source: "AUTOMATIC",
      value: realized,
      percent,
      at: goal.endDate,
      notes: "",
    };
  }

  return { outcome: null, source: null, value: realized, percent, at: null, notes: "" };
}

/** Metas encerradas (por conta ou por decisao) versus metas ainda em jogo. */
export function isFinished(goal: Goal, realized: number | null, today: string): boolean {
  return resolveGoal(goal, realized, today).outcome !== null;
}

/**
 * Monta um `GoalProgress` para uma meta que o `/goals/current` nao cobre.
 *
 * A barra de progresso e a mesma da meta vigente — reaproveitar o componente
 * evita que "atingida" tenha duas aparencias diferentes na mesma tela. O que
 * este objeto NAO tem e projecao: para uma janela encerrada nao existe
 * estimativa de fechamento, entao a projecao repete o realizado e a barra
 * simplesmente nao desenha o marcador (ela so o desenha com dias restantes).
 */
export function progressFromRealized(
  goal: Goal,
  realized: number | null,
  today: string,
): GoalProgress {
  const resolution = resolveGoal(goal, realized, today);
  const current = resolution.value ?? 0;
  const percent = percentOf(current, goal.targetValue);
  const daysTotal = windowLengthInDays(goal);
  const daysElapsed = Math.min(daysTotal, daysSince(goal.startDate, today));
  const daysRemaining = Math.max(0, daysTotal - daysElapsed);

  const status: GoalStatus =
    resolution.outcome === "ACHIEVED"
      ? "ACHIEVED"
      : resolution.outcome === "MISSED"
        ? "MISSED"
        : percent >= 100
          ? "ACHIEVED"
          : "ON_TRACK";

  return {
    goal,
    currentValue: current,
    targetValue: goal.targetValue,
    percent,
    remaining: Math.max(0, goal.targetValue - current),
    daysElapsed,
    daysRemaining,
    projectedValue: current,
    projectedPercent: percent,
    status,
    statusLabel: GOAL_STATUS_LABELS[status],
    requiredDailyAverage:
      daysRemaining > 0 ? Math.max(0, goal.targetValue - current) / daysRemaining : 0,
  };
}

/** Dias da janela, inclusivo nas duas pontas. */
export function windowLengthInDays(goal: Goal): number {
  return Math.max(1, daysSince(goal.startDate, goal.endDate) + 1);
}

/**
 * Diferenca em dias entre duas datas puras YYYY-MM-DD.
 *
 * Aritmetica sobre a data pura, sem `Date`: horario de verao e fuso nao entram
 * na conta porque nao ha hora nenhuma envolvida.
 */
export function daysSince(from: string, to: string): number {
  const start = Date.UTC(...splitDate(from));
  const end = Date.UTC(...splitDate(to));
  return Math.round((end - start) / 86_400_000);
}

function splitDate(value: string): [number, number, number] {
  const [year, month, day] = value.split("-").map(Number);
  return [year, (month ?? 1) - 1, day ?? 1];
}

export interface GoalHistorySummary {
  achieved: number;
  missed: number;
  total: number;
  /** 0–100. Sem meta encerrada, zero — e a tela mostra "—" em vez do numero. */
  successRate: number;
}

export function summarizeHistory(
  entries: readonly { outcome: GoalOutcome | null }[],
): GoalHistorySummary {
  const achieved = entries.filter((entry) => entry.outcome === "ACHIEVED").length;
  const missed = entries.filter((entry) => entry.outcome === "MISSED").length;
  const total = achieved + missed;
  return { achieved, missed, total, successRate: total > 0 ? (achieved / total) * 100 : 0 };
}
