"use client";

import * as React from "react";
import { Check, Search, UserPlus, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { KeyHint } from "@/components/common/KeyHint";
import { Spinner } from "@/components/ui/spinner";
import { useCustomers } from "@/hooks/useCustomers";
import { useDebounce } from "@/hooks/useDebounce";
import { formatPhone } from "@/lib/utils/masks";
import { UNKNOWN_CUSTOMER } from "@/lib/utils/labels";
import { cn } from "@/lib/utils/cn";

interface CustomerSelectorProps {
  customerId: string | null;
  customerName: string | null;
  onSelect: (id: string | null, name: string | null) => void;
  /** Controlado de fora para que o F10 consiga abrir o popover. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  showShortcut?: boolean;
}

export function CustomerSelector({
  customerId,
  customerName,
  onSelect,
  open,
  onOpenChange,
  showShortcut = true,
}: CustomerSelectorProps) {
  const [term, setTerm] = React.useState("");
  const debounced = useDebounce(term, 300);

  const { data, isFetching } = useCustomers({ search: debounced || undefined, limit: 8 });
  const customers = data?.data ?? [];

  React.useEffect(() => {
    if (!open) setTerm("");
  }, [open]);

  function choose(id: string | null, name: string | null) {
    onSelect(id, name);
    onOpenChange(false);
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-2 rounded border border-border bg-pdv-item px-3 py-2.5 text-left transition-colors",
            "hover:border-accent/40 hover:bg-pdv-item-hover",
          )}
        >
          <UserRound
            className={cn("h-4 w-4 shrink-0", customerId ? "text-accent" : "text-text-muted")}
          />
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-sm",
              customerId ? "text-text-primary" : "text-text-secondary",
            )}
          >
            {customerName ?? UNKNOWN_CUSTOMER}
          </span>

          {customerId ? (
            <span
              role="button"
              tabIndex={0}
              aria-label="Remover cliente da venda"
              onClick={(event) => {
                event.stopPropagation();
                onSelect(null, null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.stopPropagation();
                  event.preventDefault();
                  onSelect(null, null);
                }
              }}
              className="rounded p-0.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-danger"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          ) : showShortcut ? (
            <KeyHint>F10</KeyHint>
          ) : null}
        </button>
      </PopoverTrigger>

      <PopoverContent className="w-[320px] p-2" align="start">
        <Input
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Buscar por nome, telefone ou e-mail..."
          icon={isFetching ? <Spinner className="h-3.5 w-3.5" /> : <Search />}
          autoFocus
          className="h-9"
        />

        <div className="mt-2 max-h-64 overflow-y-auto">
          <button
            type="button"
            onClick={() => choose(null, null)}
            className={cn(
              "flex w-full items-center gap-2 rounded px-2.5 py-2 text-left text-sm transition-colors",
              "hover:bg-surface-hover",
              !customerId ? "text-text-primary" : "text-text-secondary",
            )}
          >
            <UserRound className="h-4 w-4 text-text-muted" />
            <span className="flex-1">{UNKNOWN_CUSTOMER}</span>
            {!customerId ? <Check className="h-3.5 w-3.5 text-accent" /> : null}
          </button>

          {customers.map((customer) => (
            <button
              key={customer.id}
              type="button"
              onClick={() => choose(customer.id, customer.name)}
              className={cn(
                "flex w-full items-center gap-2 rounded px-2.5 py-2 text-left text-sm transition-colors",
                "hover:bg-surface-hover",
                customer.id === customerId ? "text-text-primary" : "text-text-secondary",
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate">{customer.name}</span>
                {customer.phone ? (
                  <span className="block truncate text-xs text-text-muted">
                    {formatPhone(customer.phone)}
                  </span>
                ) : null}
              </span>
              {customer.id === customerId ? <Check className="h-3.5 w-3.5 text-accent" /> : null}
            </button>
          ))}

          {!isFetching && customers.length === 0 && debounced ? (
            <p className="px-2.5 py-6 text-center text-xs text-text-muted">
              Nenhum cliente encontrado.
            </p>
          ) : null}
        </div>

        <div className="mt-1 border-t border-border pt-2">
          <Button variant="ghost" size="sm" className="w-full justify-start" asChild>
            <a href="/clientes" target="_blank" rel="noreferrer">
              <UserPlus />
              Cadastrar novo cliente
            </a>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
