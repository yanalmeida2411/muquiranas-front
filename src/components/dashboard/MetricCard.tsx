import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { formatChange } from "@/lib/utils/currency";

interface MetricCardProps {
  label: string;
  value: string;
  icon?: React.ReactNode;
  /** Variacao percentual vs periodo anterior. */
  change?: number | null;
  /** Em despesas, subir e ruim — inverte a cor da seta. */
  invertChangeColor?: boolean;
  hint?: string;
  loading?: boolean;
  accent?: "default" | "warning" | "danger";
}

export function MetricCard({
  label,
  value,
  icon,
  change,
  invertChangeColor,
  hint,
  loading,
  accent = "default",
}: MetricCardProps) {
  if (loading) {
    return (
      <Card className="p-5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-3 h-8 w-32" />
        <Skeleton className="mt-3 h-3 w-20" />
      </Card>
    );
  }

  const hasChange = typeof change === "number" && Number.isFinite(change);
  const isUp = hasChange && change > 0;
  const isDown = hasChange && change < 0;
  const positive = invertChangeColor ? isDown : isUp;
  const negative = invertChangeColor ? isUp : isDown;

  return (
    <Card
      className={cn(
        "p-5",
        accent === "warning" && "border-warning/30",
        accent === "danger" && "border-danger/30",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-text-secondary">{label}</p>
        {icon ? (
          <span
            className={cn(
              "text-text-muted [&_svg]:size-4",
              accent === "warning" && "text-warning",
              accent === "danger" && "text-danger",
            )}
            aria-hidden="true"
          >
            {icon}
          </span>
        ) : null}
      </div>

      <p className="tabular mt-2 text-4xl font-bold leading-none text-text-primary">{value}</p>

      {hasChange ? (
        <p
          className={cn(
            "mt-3 flex items-center gap-1 text-xs",
            positive && "text-success",
            negative && "text-danger",
            !positive && !negative && "text-text-muted",
          )}
        >
          {isUp ? (
            <ArrowUp className="h-3 w-3" />
          ) : isDown ? (
            <ArrowDown className="h-3 w-3" />
          ) : (
            <Minus className="h-3 w-3" />
          )}
          <span className="tabular">{formatChange(change)}</span>
          <span className="text-text-muted">vs. período anterior</span>
        </p>
      ) : hint ? (
        <p className="mt-3 text-xs text-text-muted">{hint}</p>
      ) : null}
    </Card>
  );
}
