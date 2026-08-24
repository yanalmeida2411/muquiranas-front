"use client";

import Link from "next/link";
import { ArrowRight, Lightbulb } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { cn } from "@/lib/utils/cn";
import { useAuth } from "@/hooks/useAuth";
import { resolveInsightAction } from "@/lib/utils/insights";
import type { Capability } from "@/lib/permissions";
import type { Insight, Insights } from "@/types/analytics";

interface InsightsPanelProps {
  data?: Insights;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  /** Quantos insights mostrar. O dashboard usa poucos; /analytics mostra tudo. */
  limit?: number;
}

const TONE: Record<string, string> = {
  INFO: "border-border",
  SUCCESS: "border-success/40",
  WARNING: "border-warning/40",
  CRITICAL: "border-danger/40",
};

/**
 * Insights derivados dos dados reais.
 *
 * O texto e o emoji vem prontos do backend — e la que estao os numeros e a
 * regra que os produziu. O front nao inventa frase nem escolha de destaque:
 * se um insight nao veio, e porque o dado nao sustentava a afirmacao.
 */
export function InsightsPanel({ data, isLoading, error, onRetry, limit }: InsightsPanelProps) {
  const insights = limit ? (data?.insights ?? []).slice(0, limit) : (data?.insights ?? []);
  // Uma leitura de perfil para o painel inteiro, nao uma por linha.
  const { can } = useAuth();

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-accent" />
          Insights
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1">
        {error ? (
          <QueryError error={error} onRetry={onRetry} compact />
        ) : isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-16 rounded" />
            ))}
          </div>
        ) : insights.length === 0 ? (
          <EmptyState
            title="Nada a destacar no período"
            description="Os insights aparecem quando os dados mostram um padrão que vale a sua atenção."
            compact
          />
        ) : (
          <ul className="space-y-2">
            {insights.map((insight, index) => (
              <InsightRow key={`${insight.type}-${index}`} insight={insight} can={can} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function InsightRow({
  insight,
  can,
}: {
  insight: Insight;
  can: (capability: Capability) => boolean;
}) {
  // O destino nao sai direto do `insight.link`: o backend emite rotas que este
  // front nao serve. Ver lib/utils/insights.ts.
  const action = resolveInsightAction(insight, can);

  const body = (
    <div
      className={cn(
        "flex gap-3 rounded border bg-surface-hover p-3 transition-colors",
        TONE[insight.severity] ?? TONE.INFO,
        action && "hover:bg-surface-hover",
      )}
    >
      <span className="shrink-0 text-lg leading-none" aria-hidden="true">
        {insight.icon}
      </span>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-sm font-medium text-text-primary">{insight.title}</p>
        <p className="text-xs text-text-secondary">{insight.message}</p>
        {action ? (
          <p className="flex items-center gap-1 pt-1 text-xs font-medium text-accent">
            {action.label}
            <ArrowRight className="h-3 w-3" />
          </p>
        ) : null}
      </div>
    </div>
  );

  return (
    <li>
      {action ? (
        <Link href={action.href} className="block rounded focus-visible:outline-accent">
          {body}
        </Link>
      ) : (
        body
      )}
    </li>
  );
}
