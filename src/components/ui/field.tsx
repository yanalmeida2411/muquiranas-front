"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { Label } from "./label";

interface FieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  /** Mensagem de erro do React Hook Form; quando presente, some com a dica. */
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}

/** Wrapper padrao de campo de formulario: label, controle, erro e dica. */
export function Field({ label, htmlFor, required, error, hint, className, children }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={htmlFor} required={required}>
        {label}
      </Label>
      {children}
      {error ? (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
