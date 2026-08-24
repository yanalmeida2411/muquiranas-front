/**
 * METAS de faturamento, lucro ou quantidade de vendas.
 *
 * Tipado contra `internal/application/dto/goal.go`, mais os campos de gestão de
 * meta especificados pelo front em `CONTRACT-DELTA-METAS.md` (nome, descrição,
 * responsável, janela livre e encerramento manual). Todos os campos novos são
 * **opcionais**: uma meta criada antes deles continua abrindo na tela, e o front
 * preenche o que falta a partir do que já existe (ver `lib/goals/derive.ts`).
 */
import type { DateRangeParams } from "./api";

/**
 * `CUSTOM` é a janela livre: o usuário escolhe a data inicial e a final, que é
 * como uma meta de campanha nasce ("01/09 a 30/09"). Os outros três continuam
 * derivando a janela de `referenceDate`.
 */
export type GoalPeriod = "DAILY" | "WEEKLY" | "MONTHLY" | "CUSTOM";
export type GoalMetric = "REVENUE" | "PROFIT" | "SALES_COUNT";

/**
 * ON_TRACK  — no ritmo de bater a meta
 * AT_RISK   — a projecao fecha abaixo do alvo
 * ACHIEVED  — meta ja atingida
 * MISSED    — janela encerrada sem atingir
 */
export type GoalStatus = "ON_TRACK" | "AT_RISK" | "ACHIEVED" | "MISSED";

/** Como uma meta pode ser encerrada. */
export type GoalOutcome = "ACHIEVED" | "MISSED";

/**
 * Quem encerrou: o sistema, comparando o realizado com o alvo, ou uma pessoa.
 * A distincao importa no historico — "não atingida" decidida no braco merece
 * uma observacao explicando por que.
 */
export type GoalOutcomeSource = "AUTOMATIC" | "MANUAL";

export interface Goal {
  id: string;
  period: GoalPeriod;
  metric: GoalMetric;
  targetValue: number;
  /** Primeiro dia da janela, YYYY-MM-DD. */
  referenceDate: string;
  startDate: string;
  endDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;

  // --- Gestao de meta (CONTRACT-DELTA-METAS.md). Opcionais por compatibilidade. ---

  /** Como a meta e chamada no dia a dia. Vazio = a tela monta a partir do tipo. */
  name?: string;
  /** O que a meta significa, em uma ou duas frases. */
  description?: string;
  /** Responsavel, quando a meta tem dono. */
  ownerId?: string | null;
  ownerName?: string;

  /** Encerramento: preenchido quando a meta sai de "em andamento". */
  outcome?: GoalOutcome | null;
  /** Quando foi encerrada, RFC3339. */
  outcomeAt?: string | null;
  /** Motivo/observacao do encerramento — o "por que nao bateu". */
  outcomeNotes?: string;
  /** Quanto foi realizado no momento do encerramento. */
  outcomeValue?: number | null;
  outcomeSource?: GoalOutcomeSource | null;
}

/** O que aparece no dashboard: quanto ja foi feito e se vai bater. */
export interface GoalProgress {
  goal: Goal;
  currentValue: number;
  targetValue: number;
  percent: number;
  remaining: number;
  daysElapsed: number;
  daysRemaining: number;
  /** Estimativa de fechamento da janela. */
  projectedValue: number;
  /** 97.9 significa que a estimativa fecha 2,1% abaixo do alvo. */
  projectedPercent: number;
  status: GoalStatus;
  statusLabel: string;
  /** Quanto precisa vender por dia no que resta para atingir a meta. */
  requiredDailyAverage: number;
}

/**
 * Cria ou substitui a meta de uma janela.
 *
 * Historicamente nao existia "editar meta por id": redefinir agosto era sempre
 * um upsert na mesma combinacao periodo+metrica+data, o que evita duas metas
 * concorrentes para o mesmo mes. Com `CUSTOM` isso deixa de bastar — duas
 * campanhas podem coexistir no mesmo mes — e por isso o contrato passa a pedir
 * tambem um `PATCH /goals/:id`. Ver `CONTRACT-DELTA-METAS.md`.
 */
export interface UpsertGoalPayload {
  period: GoalPeriod;
  metric: GoalMetric;
  targetValue: number;
  /** Qualquer dia dentro da janela; o backend normaliza. Vazio = hoje. */
  referenceDate?: string;
  notes?: string;

  name?: string;
  description?: string;
  ownerId?: string | null;
  /** Obrigatorios quando `period` e `CUSTOM`; ignorados nos demais. */
  startDate?: string;
  endDate?: string;
}

/** Edicao de uma meta ja criada. Campos ausentes ficam como estao. */
export type UpdateGoalPayload = Partial<UpsertGoalPayload>;

/** Encerramento manual — o admin decide que a meta bateu, ou que nao bateu. */
export interface GoalOutcomePayload {
  outcome: GoalOutcome;
  /** Motivo/observacao. Obrigatorio na pratica quando `outcome` e MISSED. */
  notes?: string;
  /** Realizado no encerramento. Vazio = o backend usa o que ele calcula. */
  value?: number;
}

export interface GoalListParams extends DateRangeParams {
  period?: GoalPeriod;
  metric?: GoalMetric;
}
