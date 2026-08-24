"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Icone renderizado dentro do campo, a esquerda. */
  icon?: React.ReactNode;
  /** Conteudo a direita: botao de limpar, unidade, dica de atalho. */
  suffix?: React.ReactNode;
  invalid?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, type = "text", icon, suffix, invalid, ...props },
  ref,
) {
  const field = (
    <input
      type={type}
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        "h-[38px] w-full rounded border border-border-strong bg-surface px-3 text-sm text-text-primary",
        "placeholder:text-text-muted",
        "transition-colors focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/40",
        "disabled:cursor-not-allowed disabled:opacity-50",
        invalid && "border-danger/60 focus:border-danger focus:ring-danger/30",
        icon && "pl-9",
        suffix && "pr-10",
        className,
      )}
      {...props}
    />
  );

  if (!icon && !suffix) return field;

  return (
    <div className="relative w-full">
      {icon ? (
        <span
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted [&_svg]:size-4"
          aria-hidden="true"
        >
          {icon}
        </span>
      ) : null}
      {field}
      {suffix ? (
        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted">{suffix}</span>
      ) : null}
    </div>
  );
});
