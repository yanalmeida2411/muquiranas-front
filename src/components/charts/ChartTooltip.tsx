"use client";

import { cn } from "@/lib/utils/cn";

export interface TooltipRow {
  label: string;
  value: string;
  color?: string;
}

interface ChartTooltipProps {
  title: string;
  rows: TooltipRow[];
  className?: string;
}

/**
 * Tooltip padrao dos graficos.
 * O texto usa sempre tokens de tinta; a cor da serie aparece so no marcador
 * ao lado, nunca no proprio numero.
 */
export function ChartTooltip({ title, rows, className }: ChartTooltipProps) {
  return (
    <div
      className={cn(
        "min-w-[140px] rounded-lg border border-border bg-surface px-3 py-2 shadow-lg",
        className,
      )}
    >
      <p className="mb-1.5 text-xs font-medium text-text-primary">{title}</p>
      <dl className="space-y-1">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4 text-xs">
            <dt className="flex items-center gap-1.5 text-text-secondary">
              {row.color ? (
                <span
                  className="h-2 w-2 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: row.color }}
                  aria-hidden="true"
                />
              ) : null}
              {row.label}
            </dt>
            <dd className="tabular font-medium text-text-primary">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Shape minimo que o Recharts entrega em Tooltip.content.
 * A lib tipa `payload` como readonly e com generics amplos demais para
 * encaixar direto — este alias isola o unico ponto que precisa afrouxar.
 */
export interface RechartsTooltipProps<T> {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: T }>;
}
