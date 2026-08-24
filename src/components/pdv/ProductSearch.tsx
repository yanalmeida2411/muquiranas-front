"use client";

import * as React from "react";
import { Barcode, PackageSearch, Search } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { KeyHint } from "@/components/common/KeyHint";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebounce } from "@/hooks/useDebounce";
import { useProductSearch } from "@/hooks/useProducts";
import { productsApi } from "@/lib/api/products";
import { errorMessage } from "@/lib/api/errors";
import { ProductResultCard } from "./ProductResultCard";
import { UNAVAILABLE_MESSAGES, unavailableReason } from "./productAvailability";
import type { Product } from "@/types/product";

interface ProductSearchProps {
  onPick: (product: Product) => void;
  /** productId -> quantidade no carrinho, para o contador dos cards. */
  cartQuantities: Record<string, number>;
  /** Recebe o input para que a pagina consiga focar com F2. */
  inputRef: React.RefObject<HTMLInputElement>;
}

export function ProductSearch({ onPick, cartQuantities, inputRef }: ProductSearchProps) {
  const [term, setTerm] = React.useState("");
  const [resolving, setResolving] = React.useState(false);
  const debouncedTerm = useDebounce(term, 250);

  const { data, isFetching, isError, error, refetch } = useProductSearch(debouncedTerm);
  const results = data ?? [];

  /** Aplica as regras de venda antes de mandar o produto para o carrinho. */
  const pick = React.useCallback(
    (product: Product) => {
      const reason = unavailableReason(product);
      if (reason) {
        toast.error(UNAVAILABLE_MESSAGES[reason]);
        return;
      }
      onPick(product);
      setTerm("");
      inputRef.current?.focus();
    },
    [onPick, inputRef],
  );

  /**
   * Enter adiciona o primeiro resultado.
   * Leitor de codigo de barras digita tudo e ja manda Enter antes do debounce
   * rodar — nesse caso busca na hora, sem esperar.
   */
  async function handleEnter() {
    const query = term.trim();
    if (query.length < 2) return;

    const debounceIsCurrent = debouncedTerm.trim() === query;
    if (debounceIsCurrent && !isFetching && results.length > 0) {
      pick(results[0]);
      return;
    }

    setResolving(true);
    try {
      const fresh = await productsApi.search(query, 5);
      if (fresh.length === 0) {
        toast.error(`Nenhum produto encontrado para "${query}".`);
        return;
      }
      pick(fresh[0]);
    } catch (searchError) {
      toast.error(errorMessage(searchError));
    } finally {
      setResolving(false);
    }
  }

  const showPrompt = term.trim().length < 2;
  const showLoading = !showPrompt && isFetching && results.length === 0;
  const showEmpty = !showPrompt && !isFetching && results.length === 0 && !isError;

  return (
    <div className="flex h-full flex-col gap-4">
      <Input
        ref={inputRef}
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void handleEnter();
          }
        }}
        placeholder="Buscar produto, SKU ou passar o código de barras..."
        aria-label="Buscar produto"
        autoComplete="off"
        className="h-12 bg-pdv-item text-base"
        icon={resolving ? <Barcode className="animate-pulse" /> : <Search />}
        suffix={<KeyHint>F2</KeyHint>}
      />

      <div className="min-h-0 flex-1 overflow-y-auto">
        {showPrompt ? (
          <EmptyState
            icon={<PackageSearch />}
            title="Comece a buscar"
            description="Digite ao menos 2 caracteres ou passe o código de barras. Enter adiciona o primeiro resultado."
          />
        ) : isError ? (
          <QueryError error={error} onRetry={() => void refetch()} compact />
        ) : showLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-[110px] rounded-lg" />
            ))}
          </div>
        ) : showEmpty ? (
          <EmptyState
            icon={<PackageSearch />}
            title="Nenhum produto encontrado"
            description={`Nada corresponde a "${term.trim()}".`}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {results.map((product, index) => (
              <ProductResultCard
                key={product.id}
                product={product}
                onSelect={pick}
                inCart={cartQuantities[product.id] ?? 0}
                highlighted={index === 0}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
