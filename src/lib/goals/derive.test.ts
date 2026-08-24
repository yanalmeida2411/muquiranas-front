import { describe, expect, it } from "vitest";
import {
  daysSince,
  goalDisplayName,
  isWindowOpen,
  percentOf,
  progressFromRealized,
  realizedFromOverview,
  resolveGoal,
  summarizeHistory,
  windowLengthInDays,
} from "./derive";
import type { AnalyticsOverview } from "@/types/analytics";
import type { Goal } from "@/types/goal";

function makeGoal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: "g1",
    period: "MONTHLY",
    metric: "REVENUE",
    targetValue: 50_000,
    referenceDate: "2026-09-01",
    startDate: "2026-09-01",
    endDate: "2026-09-30",
    notes: "",
    createdAt: "2026-08-28T12:00:00Z",
    updatedAt: "2026-08-28T12:00:00Z",
    ...overrides,
  };
}

describe("nome da meta", () => {
  it("usa o nome quando ele existe", () => {
    expect(goalDisplayName(makeGoal({ name: "Setembro do sertanejo" }))).toBe(
      "Setembro do sertanejo",
    );
  });

  it("meta antiga, sem nome, volta a ser identificada pelo tipo e periodo", () => {
    expect(goalDisplayName(makeGoal())).toBe("Faturamento · mensal");
  });

  it("nome so de espaco nao conta como nome", () => {
    expect(goalDisplayName(makeGoal({ name: "   " }))).toBe("Faturamento · mensal");
  });
});

describe("realizado a partir do overview", () => {
  const overview = {
    revenue: 37_500,
    profit: 12_000,
    salesCount: 480,
  } as AnalyticsOverview;

  it("cada metrica le o proprio campo", () => {
    expect(realizedFromOverview(overview, "REVENUE")).toBe(37_500);
    expect(realizedFromOverview(overview, "PROFIT")).toBe(12_000);
    expect(realizedFromOverview(overview, "SALES_COUNT")).toBe(480);
  });

  it("sem overview, nao ha resultado — e nao zero", () => {
    // Zero significaria "o bar nao vendeu nada"; null significa "ainda nao sei".
    expect(realizedFromOverview(undefined, "REVENUE")).toBeNull();
  });
});

describe("janela da meta", () => {
  it("o ultimo dia ainda esta dentro da janela", () => {
    expect(isWindowOpen(makeGoal(), "2026-09-30")).toBe(true);
    expect(isWindowOpen(makeGoal(), "2026-10-01")).toBe(false);
  });

  it("conta os dois extremos", () => {
    expect(windowLengthInDays(makeGoal())).toBe(30);
    expect(windowLengthInDays(makeGoal({ startDate: "2026-09-10", endDate: "2026-09-10" }))).toBe(
      1,
    );
  });

  it("atravessa mes e ano sem se perder", () => {
    expect(daysSince("2026-12-28", "2027-01-03")).toBe(6);
    expect(daysSince("2026-02-28", "2026-03-01")).toBe(1);
    // 2028 e bissexto: 29 de fevereiro existe.
    expect(daysSince("2028-02-28", "2028-03-01")).toBe(2);
  });
});

describe("resultado da meta", () => {
  it("com a janela aberta e o alvo longe, a meta segue em andamento", () => {
    const resolution = resolveGoal(makeGoal(), 37_500, "2026-09-20");

    expect(resolution.outcome).toBeNull();
    expect(resolution.percent).toBeCloseTo(75);
  });

  it("alcancar o alvo ja atinge a meta, mesmo com a janela aberta", () => {
    const resolution = resolveGoal(makeGoal(), 50_000, "2026-09-20");

    expect(resolution.outcome).toBe("ACHIEVED");
    expect(resolution.source).toBe("AUTOMATIC");
    // Sem encerramento gravado, nao ha data de conclusao a declarar.
    expect(resolution.at).toBeNull();
  });

  it("a janela fechar sem alcancar torna a meta nao atingida", () => {
    const resolution = resolveGoal(makeGoal(), 42_000, "2026-10-01");

    expect(resolution.outcome).toBe("MISSED");
    expect(resolution.source).toBe("AUTOMATIC");
    expect(resolution.at).toBe("2026-09-30");
    expect(resolution.percent).toBeCloseTo(84);
  });

  it("sem resultado apurado, uma janela fechada continua nao atingida — sem percentual", () => {
    const resolution = resolveGoal(makeGoal(), null, "2026-10-01");

    expect(resolution.outcome).toBe("MISSED");
    expect(resolution.percent).toBeNull();
  });

  it("o encerramento manual vence o calculo", () => {
    const goal = makeGoal({
      outcome: "ACHIEVED",
      outcomeSource: "MANUAL",
      outcomeValue: 48_000,
      outcomeAt: "2026-09-28T18:00:00Z",
      outcomeNotes: "Evento do dia 27 entrou fora do sistema.",
    });

    // O realizado apurado diria "nao atingida"; a decisao humana diz outra coisa.
    const resolution = resolveGoal(goal, 42_000, "2026-10-01");

    expect(resolution.outcome).toBe("ACHIEVED");
    expect(resolution.source).toBe("MANUAL");
    expect(resolution.value).toBe(48_000);
    expect(resolution.notes).toContain("fora do sistema");
  });

  it("marcar como nao atingida vale mesmo com a meta batida no papel", () => {
    const goal = makeGoal({ outcome: "MISSED", outcomeSource: "MANUAL", outcomeValue: 51_000 });
    const resolution = resolveGoal(goal, 51_000, "2026-09-20");

    expect(resolution.outcome).toBe("MISSED");
    expect(resolution.percent).toBeCloseTo(102);
  });
});

describe("progresso derivado de uma janela encerrada", () => {
  it("responde objetivo, atual, percentual e quanto faltou", () => {
    const progress = progressFromRealized(makeGoal(), 37_500, "2026-10-01");

    expect(progress.targetValue).toBe(50_000);
    expect(progress.currentValue).toBe(37_500);
    expect(progress.percent).toBeCloseTo(75);
    expect(progress.remaining).toBe(12_500);
    expect(progress.status).toBe("MISSED");
    expect(progress.daysRemaining).toBe(0);
  });

  it("nao projeta nada para uma janela que ja acabou", () => {
    const progress = progressFromRealized(makeGoal(), 37_500, "2026-10-01");

    // Projecao igual ao realizado faz a barra nao desenhar o marcador.
    expect(progress.projectedValue).toBe(progress.currentValue);
    expect(progress.requiredDailyAverage).toBe(0);
  });

  it("meta batida nao mostra saldo negativo a alcancar", () => {
    const progress = progressFromRealized(makeGoal(), 62_000, "2026-10-01");

    expect(progress.status).toBe("ACHIEVED");
    expect(progress.remaining).toBe(0);
    expect(progress.percent).toBeCloseTo(124);
  });
});

describe("percentual", () => {
  it("alvo zero nao explode a conta", () => {
    expect(percentOf(100, 0)).toBe(0);
  });

  it("periodo sem venda nenhuma e 0%, nao erro", () => {
    expect(percentOf(0, 50_000)).toBe(0);
  });
});

describe("resumo do historico", () => {
  it("conta atingidas, nao atingidas e a taxa de sucesso", () => {
    const summary = summarizeHistory([
      { outcome: "ACHIEVED" },
      { outcome: "ACHIEVED" },
      { outcome: "MISSED" },
      { outcome: "ACHIEVED" },
    ]);

    expect(summary.achieved).toBe(3);
    expect(summary.missed).toBe(1);
    expect(summary.total).toBe(4);
    expect(summary.successRate).toBe(75);
  });

  it("meta em andamento nao entra na conta do historico", () => {
    const summary = summarizeHistory([{ outcome: null }, { outcome: "ACHIEVED" }]);

    expect(summary.total).toBe(1);
    expect(summary.successRate).toBe(100);
  });

  it("sem historico, a taxa e zero — e a tela mostra um traco", () => {
    expect(summarizeHistory([])).toEqual({
      achieved: 0,
      missed: 0,
      total: 0,
      successRate: 0,
    });
  });
});
