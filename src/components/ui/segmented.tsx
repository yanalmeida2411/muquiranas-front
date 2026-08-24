"use client";

import { cn } from "@/lib/utils/cn";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  size?: "sm" | "default";
  "aria-label"?: string;
}

/**
 * Grupo de botoes exclusivos — usado em filtros de periodo e
 * na escolha entre desconto fixo e percentual.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  size = "default",
  ...props
}: SegmentedProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={props["aria-label"]}
      className={cn(
        "inline-flex items-center gap-0.5 rounded border border-border bg-surface p-0.5",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[4px] font-medium transition-colors [&_svg]:size-3.5",
              size === "sm" ? "h-7 px-2 text-xs" : "h-8 px-3 text-sm",
              active
                ? "bg-accent text-accent-fg"
                : "text-text-secondary hover:bg-surface-hover hover:text-text-primary",
            )}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
