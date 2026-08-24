"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { Hint } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils/cn";
import { formatCurrency, formatInteger } from "@/lib/utils/currency";
import { SEGMENT_VARIANT } from "@/lib/utils/analytics";
import type { CustomerSegments, SegmentSummary } from "@/types/analytics";

interface SegmentsPanelProps {
  data?: CustomerSegments;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

/** Mapeia a variante do badge para as classes da faixa colorida do card. */
const TONE: Record<string, string> = {
  accent: "border-accent/40 bg-accent-subtle",
  success: "border-success/40 bg-success/10",
  warning: "border-warning/40 bg-warning/10",
  danger: "border-danger/40 bg-danger/10",
  neutral: "border-border bg-surface-hover",
};

/**
 * Segmentacao automatica da carteira.
 *
 * Cada card e clicavel e leva para a lista de clientes daquele segmento —
 * segmentacao que so informa nao serve; ela existe para virar acao (chamar os
 * "em risco", agradecer os VIP).
 */
export function SegmentsPanel({ data, isLoading, error, onRetry }: SegmentsPanelProps) {
  const segments = data?.segments ?? [];

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle>Segmentos de clientes</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">
            Classificação automática pelo comportamento de compra
          </p>
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        {error ? (
          <QueryError error={error} onRetry={onRetry} compact />
        ) : isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-24 rounded" />
            ))}
          </div>
        ) : segments.length === 0 ? (
          <EmptyState
            title="Ainda não há clientes suficientes"
            description="A segmentação precisa de histórico de compras para classificar alguém."
            compact
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {segments.map((segment) => (
              <SegmentCard key={segment.segment} segment={segment} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SegmentCard({ segment }: { segment: SegmentSummary }) {
  return (
    <Hint label={segment.description}>
      <Link
        href={`/clientes?segment=${segment.segment}`}
        className={cn(
          "block rounded border p-3 transition-opacity hover:opacity-80",
          TONE[SEGMENT_VARIANT[segment.segment]] ?? TONE.neutral,
        )}
      >
        <p className="text-sm font-medium text-text-primary">{segment.label}</p>
        <p className="tabular mt-1 text-2xl font-bold text-text-primary">
          {formatInteger(segment.customerCount)}
        </p>
        <p className="tabular mt-0.5 text-xs text-text-secondary">
          {formatCurrency(segment.totalSpent)} · {segment.share.toFixed(0)}% da carteira
        </p>
      </Link>
    </Hint>
  );
}
