"use client";

import * as React from "react";
import { useMutation, useQueries, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { goalsApi } from "@/lib/api/goals";
import { analyticsApi } from "@/lib/api/analytics";
import { queryKeys } from "@/lib/queryKeys";
import { useMutationFeedback } from "./useToastMutation";
import { dayKey } from "@/lib/utils/date";
import {
  isWindowOpen,
  progressFromRealized,
  realizedFromOverview,
  resolveGoal,
  summarizeHistory,
  type GoalHistorySummary,
  type GoalResolution,
} from "@/lib/goals/derive";
import type {
  Goal,
  GoalListParams,
  GoalOutcomePayload,
  GoalProgress,
  UpdateGoalPayload,
  UpsertGoalPayload,
} from "@/types/goal";

export function useGoals(params?: GoalListParams) {
  return useQuery({
    queryKey: queryKeys.goals.list(params ?? {}),
    queryFn: () => goalsApi.list(params),
  });
}

/** Progresso das metas vigentes — alimenta o dashboard e a tela /metas. */
export function useGoalProgress() {
  return useQuery({
    queryKey: queryKeys.goals.current,
    queryFn: () => goalsApi.current(),
    staleTime: 60_000,
  });
}

/**
 * Quantas janelas encerradas a tela vai buscar resultado.
 *
 * Cada uma custa uma chamada de `/analytics/overview`. Vinte e quatro cobre
 * dois anos de meta mensal — folgado para a leitura de desempenho que o
 * historico serve, e um teto e melhor do que uma tela que dispara uma consulta
 * por meta desde a fundacao do bar.
 */
const HISTORY_RESULT_LIMIT = 24;

export interface GoalEntry {
  goal: Goal;
  /** Do backend quando a meta e vigente; derivado da janela quando ja fechou. */
  progress: GoalProgress | null;
  resolution: GoalResolution;
  /** Realizado na janela. `null` = ainda nao foi possivel apurar. */
  realized: number | null;
  isLoadingResult: boolean;
}

export interface GoalBoard {
  /** Janela aberta e sem encerramento — as unicas sobre as quais da para agir. */
  active: GoalEntry[];
  /** Encerradas, da mais recente para a mais antiga. */
  history: GoalEntry[];
  summary: GoalHistorySummary;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
  /**
   * true quando nenhuma meta carregada traz os campos de gestao (nome,
   * encerramento). Serve para a tela avisar que o backend ainda nao publicou o
   * modulo — ver CONTRACT-DELTA-METAS.md.
   */
  managementFieldsMissing: boolean;
}

/**
 * A tela de metas inteira, montada a partir do que ja existe.
 *
 * O backend responde "as metas que cobrem hoje" (`/goals/current`). O historico
 * — se a meta de agosto bateu — nao vem de lugar nenhum hoje, mas da para
 * apurar com dado REAL: `/analytics/overview` na janela da meta devolve
 * faturamento, lucro e quantidade de vendas daquele periodo, que sao exatamente
 * as tres metricas possiveis. O front nao soma venda; ele compara agregado
 * pronto com alvo. Ver `lib/goals/derive.ts`.
 */
export function useGoalBoard(): GoalBoard {
  const goals = useGoals();
  const progress = useGoalProgress();

  const today = dayKey(new Date());
  const all = React.useMemo(() => goals.data?.data ?? [], [goals.data]);

  // So as janelas fechadas precisam de apuracao: as abertas ja vem em
  // /goals/current, e as futuras nao tem resultado para apurar.
  const needsResult = React.useMemo(
    () =>
      all
        .filter((goal) => !isWindowOpen(goal, today))
        .sort((a, b) => b.endDate.localeCompare(a.endDate))
        .slice(0, HISTORY_RESULT_LIMIT),
    [all, today],
  );

  const overviews = useQueries({
    queries: needsResult.map((goal) => {
      const params = { startDate: goal.startDate, endDate: goal.endDate };
      return {
        queryKey: queryKeys.analytics.overview(params),
        queryFn: () => analyticsApi.overview(params),
        // Janela encerrada nao muda mais: o resultado pode ficar em cache o dia
        // todo em vez de ser refeito a cada visita a tela.
        staleTime: 30 * 60_000,
        // Quem tem "goals.manage" sem "analytics.view" recebe 403 aqui. A tela
        // continua listando a meta, so sem o resultado apurado — insistir na
        // chamada nao mudaria isso.
        retry: false,
      };
    }),
  });

  const realizedById = React.useMemo(() => {
    const map = new Map<string, { value: number | null; loading: boolean }>();
    needsResult.forEach((goal, index) => {
      const query = overviews[index];
      map.set(goal.id, {
        value: realizedFromOverview(query?.data, goal.metric),
        loading: Boolean(query?.isLoading),
      });
    });
    return map;
    // `overviews` e um array novo a cada render; o que muda de verdade e o
    // conteudo, capturado pela assinatura abaixo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsResult, overviews.map((query) => `${query.status}`).join("|")]);

  const entries = React.useMemo<GoalEntry[]>(() => {
    const currentById = new Map((progress.data ?? []).map((item) => [item.goal.id, item]));

    return all.map((goal) => {
      const live = currentById.get(goal.id);
      const apurado = realizedById.get(goal.id);
      const realized = live ? live.currentValue : (apurado?.value ?? null);
      const resolution = resolveGoal(goal, realized, today);

      return {
        goal,
        // O progresso do backend e sempre preferido: ele conhece a projecao e o
        // ritmo necessario, que o front nao tem como recalcular sozinho.
        progress: live ?? (realized === null ? null : progressFromRealized(goal, realized, today)),
        resolution,
        realized,
        isLoadingResult: Boolean(apurado?.loading),
      };
    });
  }, [all, progress.data, realizedById, today]);

  const active = React.useMemo(
    () =>
      entries
        .filter((entry) => entry.resolution.outcome === null)
        .sort((a, b) => a.goal.endDate.localeCompare(b.goal.endDate)),
    [entries],
  );

  const history = React.useMemo(
    () =>
      entries
        .filter((entry) => entry.resolution.outcome !== null)
        .sort((a, b) => b.goal.endDate.localeCompare(a.goal.endDate)),
    [entries],
  );

  return {
    active,
    history,
    summary: summarizeHistory(history.map((entry) => entry.resolution)),
    isLoading: goals.isLoading || progress.isLoading,
    isError: goals.isError,
    error: goals.error,
    refetch: () => {
      void goals.refetch();
      void progress.refetch();
    },
    // Nenhuma meta com `outcome` definido E nenhuma com `name`: o backend nao
    // conhece os campos. Uma meta com nome preenchido ja prova o contrario.
    managementFieldsMissing:
      all.length > 0 && all.every((goal) => goal.name === undefined && goal.outcome === undefined),
  };
}

/** Invalidacoes comuns a toda escrita de meta. */
const GOAL_INVALIDATIONS = [
  queryKeys.goals.all,
  queryKeys.analytics.all,
  queryKeys.dashboard.all,
] as const;

export function useUpsertGoal() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: UpsertGoalPayload) => goalsApi.upsert(payload),
    onSuccess: (goal, payload) => {
      warnIfFieldsDropped(goal, payload);
      toast.success("Meta salva.");
      invalidate([...GOAL_INVALIDATIONS]);
    },
    onError: showError,
  });
}

export function useUpdateGoal() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateGoalPayload }) =>
      goalsApi.update(id, payload),
    onSuccess: (goal, { payload }) => {
      warnIfFieldsDropped(goal, payload);
      toast.success("Meta atualizada.");
      invalidate([...GOAL_INVALIDATIONS]);
    },
    onError: showError,
  });
}

export function useSetGoalOutcome() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: GoalOutcomePayload }) =>
      goalsApi.setOutcome(id, payload),
    onSuccess: (goal) => {
      toast.success(
        goal.outcome === "MISSED"
          ? "Meta registrada como não atingida."
          : "Meta registrada como atingida.",
      );
      invalidate([...GOAL_INVALIDATIONS]);
    },
    onError: showError,
  });
}

export function useClearGoalOutcome() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (id: string) => goalsApi.clearOutcome(id),
    onSuccess: () => {
      toast.success("Meta reaberta. O resultado volta a ser calculado pelo sistema.");
      invalidate([...GOAL_INVALIDATIONS]);
    },
    onError: showError,
  });
}

export function useDeleteGoal() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (id: string) => goalsApi.remove(id),
    onSuccess: () => {
      toast.success("Meta removida.");
      invalidate([...GOAL_INVALIDATIONS]);
    },
    onError: showError,
  });
}

/**
 * Avisa quando o backend aceitou a chamada mas descartou os campos novos.
 *
 * Um "meta salva" sobre um nome que nao foi gravado faz o usuario repetir o
 * cadastro achando que errou. A descricao nao entra no aviso porque ela tem
 * plano B: o formulario a envia tambem em `notes`, que o backend ja persiste.
 */
function warnIfFieldsDropped(saved: Goal, payload: UpdateGoalPayload) {
  const askedForName = Boolean(payload.name?.trim());
  if (askedForName && saved.name === undefined) {
    toast.warning(
      "O nome e o responsável ainda não são gravados pelo servidor — a meta foi salva sem eles. " +
        "A descrição foi preservada nas observações.",
      { duration: 8000 },
    );
  }
}
