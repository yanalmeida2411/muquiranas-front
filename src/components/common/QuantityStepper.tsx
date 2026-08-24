"use client";

import { Minus, Plus } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils/cn";

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Unidades como KG aceitam decimal. */
  allowDecimal?: boolean;
  size?: "sm" | "default";
  className?: string;
  label?: string;
}

/** Controle de quantidade com botoes grandes o bastante para uso rapido no balcao. */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max,
  step = 1,
  allowDecimal = false,
  size = "default",
  className,
  label = "Quantidade",
}: QuantityStepperProps) {
  const [text, setText] = React.useState(String(value));
  const [editing, setEditing] = React.useState(false);

  React.useEffect(() => {
    if (!editing) setText(String(value));
  }, [value, editing]);

  const clamp = (next: number) => {
    const bounded = Math.max(min, max !== undefined ? Math.min(next, max) : next);
    return allowDecimal ? Math.round(bounded * 1000) / 1000 : Math.round(bounded);
  };

  const atMax = max !== undefined && value >= max;
  const buttonSize = size === "sm" ? "h-7 w-7" : "h-8 w-8";

  return (
    <div
      className={cn("inline-flex items-center rounded border border-border bg-surface", className)}
    >
      <button
        type="button"
        onClick={() => onChange(clamp(value - step))}
        disabled={value <= min}
        aria-label="Diminuir quantidade"
        className={cn(
          buttonSize,
          "flex items-center justify-center rounded-l text-text-secondary transition-colors",
          "hover:bg-surface-hover hover:text-text-primary disabled:opacity-35 disabled:hover:bg-transparent",
        )}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>

      <input
        aria-label={label}
        inputMode={allowDecimal ? "decimal" : "numeric"}
        value={text}
        onFocus={(event) => {
          setEditing(true);
          event.target.select();
        }}
        onChange={(event) => setText(event.target.value)}
        onBlur={() => {
          setEditing(false);
          const parsed = Number(text.replace(",", "."));
          onChange(Number.isFinite(parsed) ? clamp(parsed) : value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        className={cn(
          "tabular w-11 border-x border-border bg-transparent text-center text-sm text-text-primary",
          "focus:outline-none focus:ring-1 focus:ring-inset focus:ring-accent/50",
          size === "sm" ? "h-7" : "h-8",
        )}
      />

      <button
        type="button"
        onClick={() => onChange(clamp(value + step))}
        disabled={atMax}
        aria-label="Aumentar quantidade"
        title={atMax ? "Quantidade limitada pelo estoque disponível" : undefined}
        className={cn(
          buttonSize,
          "flex items-center justify-center rounded-r text-text-secondary transition-colors",
          "hover:bg-surface-hover hover:text-text-primary disabled:opacity-35 disabled:hover:bg-transparent",
        )}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
