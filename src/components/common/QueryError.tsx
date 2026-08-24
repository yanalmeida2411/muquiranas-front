"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";

interface QueryErrorProps {
  error: unknown;
  onRetry?: () => void;
  className?: string;
  compact?: boolean;
}

/** Estado de erro de uma query — mostra a mensagem que o backend devolveu. */
export function QueryError({ error, onRetry, className, compact }: QueryErrorProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 text-center",
        compact ? "px-4 py-8" : "px-6 py-14",
        className,
      )}
      role="alert"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-danger-subtle text-danger">
        <AlertTriangle className="h-5 w-5" />
      </span>
      <div className="space-y-1">
        <p className="text-sm font-medium text-text-primary">Não foi possível carregar</p>
        <p className="mx-auto max-w-sm text-sm text-text-secondary">{errorMessage(error)}</p>
      </div>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RotateCcw />
          Tentar novamente
        </Button>
      ) : null}
    </div>
  );
}
