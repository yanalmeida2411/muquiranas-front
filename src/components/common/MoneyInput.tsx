"use client";

import * as React from "react";
import { Input, type InputProps } from "@/components/ui/input";
import { formatAmount, parseCurrency } from "@/lib/utils/currency";

interface MoneyInputProps extends Omit<InputProps, "value" | "onChange" | "type"> {
  value: number;
  onChange: (value: number) => void;
}

/**
 * Campo monetario em pt-BR.
 * Enquanto o usuario digita mantem o texto cru; ao sair do campo normaliza
 * para 1.234,50. Para fora, sempre entrega number.
 */
export const MoneyInput = React.forwardRef<HTMLInputElement, MoneyInputProps>(function MoneyInput(
  { value, onChange, onBlur, onFocus, className, ...props },
  ref,
) {
  const [text, setText] = React.useState(() => (value ? formatAmount(value) : ""));
  const [editing, setEditing] = React.useState(false);

  // Reflete mudancas vindas de fora (reset de formulario) sem atropelar a digitacao.
  React.useEffect(() => {
    if (!editing) setText(value ? formatAmount(value) : "");
  }, [value, editing]);

  return (
    <Input
      ref={ref}
      inputMode="decimal"
      className={`tabular ${className ?? ""}`}
      value={text}
      placeholder="0,00"
      icon={<span className="text-xs font-medium">R$</span>}
      onFocus={(event) => {
        setEditing(true);
        event.target.select();
        onFocus?.(event);
      }}
      onChange={(event) => {
        const raw = event.target.value;
        setText(raw);
        onChange(parseCurrency(raw));
      }}
      onBlur={(event) => {
        setEditing(false);
        const parsed = parseCurrency(event.target.value);
        setText(parsed ? formatAmount(parsed) : "");
        onChange(parsed);
        onBlur?.(event);
      }}
      {...props}
    />
  );
});
