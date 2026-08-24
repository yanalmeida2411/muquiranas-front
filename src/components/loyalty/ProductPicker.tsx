"use client";

import * as React from "react";
import { Check, Package, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useProduct, useProductSearch } from "@/hooks/useProducts";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils/cn";

interface ProductPickerProps {
  value: string | null;
  onChange: (productId: string | null) => void;
}

/**
 * Seletor de produto por busca.
 *
 * Reaproveita `/products/search`, o mesmo endpoint do PDV — nao existe uma
 * listagem completa carregada em memoria aqui, porque o catalogo cresce e a
 * busca ja resolve com 20 resultados.
 */
export function ProductPicker({ value, onChange }: ProductPickerProps) {
  const [open, setOpen] = React.useState(false);
  const [term, setTerm] = React.useState("");
  const debounced = useDebounce(term, 250);

  // O produto ja selecionado precisa aparecer no botao mesmo sem busca ativa.
  const selected = useProduct(value);
  const results = useProductSearch(debounced, open && debounced.length > 0);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          className="w-full justify-start font-normal"
          aria-label="Escolher produto"
        >
          <Package />
          {selected.data ? (
            <span className="truncate">{selected.data.name}</span>
          ) : (
            <span className="text-text-muted">Buscar produto…</span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <div className="border-b border-border p-2">
          <Input
            autoFocus
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Nome, SKU ou código de barras"
            icon={<Search className="h-4 w-4" />}
          />
        </div>

        <div className="max-h-64 overflow-y-auto p-1">
          {debounced.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-text-muted">
              Digite para buscar no catálogo.
            </p>
          ) : results.isLoading ? (
            <div className="flex justify-center py-6">
              <Spinner />
            </div>
          ) : (results.data?.length ?? 0) === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-text-muted">
              Nenhum produto encontrado.
            </p>
          ) : (
            results.data?.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => {
                  onChange(product.id);
                  setOpen(false);
                  setTerm("");
                }}
                className={cn(
                  "flex w-full items-center gap-2 rounded px-2 py-2 text-left text-sm transition-colors hover:bg-surface-hover",
                  product.id === value && "bg-accent-subtle",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-text-primary">{product.name}</span>
                  <span className="block text-xs text-text-muted">{product.sku}</span>
                </span>
                {product.id === value ? <Check className="h-4 w-4 shrink-0 text-accent" /> : null}
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
