"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, invalid, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        "min-h-[76px] w-full rounded border border-border-strong bg-surface px-3 py-2 text-sm text-text-primary",
        "placeholder:text-text-muted",
        "transition-colors focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/40",
        "disabled:cursor-not-allowed disabled:opacity-50",
        invalid && "border-danger/60 focus:border-danger focus:ring-danger/30",
        className,
      )}
      {...props}
    />
  );
});
