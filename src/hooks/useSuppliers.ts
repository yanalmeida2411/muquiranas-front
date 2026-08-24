"use client";

import * as React from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { suppliersApi } from "@/lib/api/suppliers";
import { productsApi } from "@/lib/api/products";
import { inventoryApi } from "@/lib/api/inventory";
import { ApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/queryKeys";
import { useMutationFeedback } from "./useToastMutation";
import {
  deriveSuppliers,
  paginate,
  searchSuppliers,
  supplierKey,
  type DerivedSupplier,
} from "@/lib/suppliers/derive";
import type { PaginatedResponse, PaginationParams } from "@/types/api";
import type { Product } from "@/types/product";
import type { StockMovement } from "@/types/inventory";
import type {
  Supplier,
  SupplierListParams,
  SupplierPayload,
  SupplierPurchase,
  SupplierStats,
} from "@/types/supplier";

/** O cadastro de fornecedores ainda pode nao existir no backend. */
export function isSupplierModuleMissing(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.status === 501);
}

/**
 * Teto de paginas lidas na derivacao.
 *
 * 100 e o limite por pagina do backend. Cinco paginas cobrem 500 produtos e 500
 * entradas — folgado para um bar, e um teto e melhor do que um laco que varre a
 * base inteira toda vez que alguem abre a tela.
 */
const MAX_PAGES = 5;
const PAGE_SIZE = 100;

async function fetchAll<T>(
  fetchPage: (page: number) => Promise<PaginatedResponse<T>>,
): Promise<T[]> {
  const first = await fetchPage(1);
  const all = [...first.data];
  const pages = Math.min(first.meta.totalPages ?? 1, MAX_PAGES);

  for (let page = 2; page <= pages; page++) {
    const next = await fetchPage(page);
    all.push(...next.data);
  }
  return all;
}

/**
 * Fornecedores derivados do catalogo + entradas de estoque.
 *
 * Dado real, nao simulado: produtos com `supplierName` preenchido e as
 * movimentacoes `ENTRY` que ja alimentam a tela de estoque. Ver
 * `lib/suppliers/derive.ts` para as duas aproximacoes assumidas.
 */
export function useDerivedSuppliers(enabled = true) {
  return useQuery({
    queryKey: queryKeys.suppliers.derived,
    queryFn: async (): Promise<DerivedSupplier[]> => {
      const [products, entries] = await Promise.all([
        fetchAll<Product>((page) => productsApi.list({ page, limit: PAGE_SIZE })),
        fetchAll<StockMovement>((page) =>
          inventoryApi.movements({ page, limit: PAGE_SIZE, type: "ENTRY" }),
        ),
      ]);
      return deriveSuppliers(products, entries);
    },
    enabled,
    // O catalogo nao muda a cada minuto e a derivacao custa varias chamadas.
    staleTime: 5 * 60_000,
  });
}

/** Cadastro de fornecedores no backend. */
export function useSupplierRegistry(params: SupplierListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.suppliers.list(params),
    queryFn: () => suppliersApi.list(params),
    enabled,
    placeholderData: keepPreviousData,
    // Nao insistir num modulo que ainda nao existe.
    retry: (failureCount, error) => !isSupplierModuleMissing(error) && failureCount < 2,
  });
}

export interface SupplierDirectory {
  suppliers: Supplier[];
  meta: PaginatedResponse<Supplier>["meta"] | undefined;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
  /** "registry" = veio do cadastro; "derived" = montado a partir do estoque. */
  mode: "registry" | "derived";
}

/**
 * A listagem da tela, venha de onde vier.
 *
 * Tenta o cadastro primeiro. Se o backend ainda nao publicou `/suppliers`,
 * cai para a visao derivada do estoque em vez de mostrar uma tela vazia — o bar
 * ja tem fornecedores, mesmo sem cadastro formal deles.
 */
export function useSupplierDirectory(params: SupplierListParams): SupplierDirectory {
  const registry = useSupplierRegistry(params);
  const missing = isSupplierModuleMissing(registry.error);
  const derived = useDerivedSuppliers(missing);

  const page = params.page ?? 1;
  const limit = params.limit ?? 20;

  const derivedPage = React.useMemo(() => {
    const all = derived.data ?? [];
    const filtered = searchSuppliers(all, params.search ?? "");
    const byStatus =
      params.status === "active"
        ? filtered.filter((supplier) => supplier.isActive)
        : params.status === "inactive"
          ? filtered.filter((supplier) => !supplier.isActive)
          : filtered;
    return paginate(byStatus, page, limit);
  }, [derived.data, params.search, params.status, page, limit]);

  if (missing) {
    return {
      suppliers: derivedPage.data,
      meta: derivedPage.meta,
      isLoading: derived.isLoading,
      isError: derived.isError,
      error: derived.error,
      refetch: () => void derived.refetch(),
      mode: "derived",
    };
  }

  return {
    suppliers: registry.data?.data ?? [],
    meta: registry.data?.meta,
    isLoading: registry.isLoading,
    isError: registry.isError,
    error: registry.error,
    refetch: () => void registry.refetch(),
    mode: "registry",
  };
}

export interface SupplierDetail {
  supplier: Supplier | undefined;
  stats: SupplierStats | undefined;
  purchases: SupplierPurchase[];
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
  mode: "registry" | "derived";
}

/**
 * Detalhe do fornecedor: cadastro + resumo + historico.
 *
 * O historico e o resumo saem do cadastro quando ele existe; senao, da mesma
 * derivacao da listagem, encontrada pelo id (que no modo derivado e o slug do
 * nome).
 */
export function useSupplierDetail(id: string | null): SupplierDetail {
  const registry = useQuery({
    queryKey: queryKeys.suppliers.detail(id ?? ""),
    queryFn: () => suppliersApi.get(id as string),
    enabled: Boolean(id),
    retry: (failureCount, error) => !isSupplierModuleMissing(error) && failureCount < 2,
  });

  const missing = isSupplierModuleMissing(registry.error);
  const derived = useDerivedSuppliers(Boolean(id) && missing);

  const stats = useQuery({
    queryKey: queryKeys.suppliers.stats(id ?? ""),
    queryFn: () => suppliersApi.stats(id as string),
    enabled: Boolean(id) && !missing && registry.isSuccess,
    retry: false,
  });

  const purchases = useQuery({
    queryKey: queryKeys.suppliers.purchases(id ?? "", { limit: 50 }),
    queryFn: () => suppliersApi.purchases(id as string, { page: 1, limit: 50 }),
    enabled: Boolean(id) && !missing && registry.isSuccess,
    retry: false,
  });

  const found = React.useMemo(() => {
    if (!id) return undefined;
    const key = supplierKey(id);
    return (derived.data ?? []).find((supplier) => supplierKey(supplier.id) === key);
  }, [derived.data, id]);

  if (missing) {
    return {
      supplier: found,
      stats: found
        ? {
            supplierId: found.id,
            name: found.name,
            totalPurchased: found.totalPurchased,
            purchaseCount: found.purchaseCount,
            averagePurchase: found.averagePurchase,
            lastPurchaseAt: found.lastPurchaseAt,
            lastPurchaseAmount: found.lastPurchaseAmount,
            firstPurchaseAt: found.firstPurchaseAt,
            productCount: found.productCount,
            topProducts: found.topProducts,
          }
        : undefined,
      purchases: found?.purchases ?? [],
      isLoading: derived.isLoading,
      isError: derived.isError || (!derived.isLoading && !found),
      error: derived.error,
      refetch: () => void derived.refetch(),
      mode: "derived",
    };
  }

  return {
    supplier: registry.data,
    stats: stats.data,
    purchases: purchases.data?.data ?? [],
    isLoading: registry.isLoading,
    isError: registry.isError,
    error: registry.error,
    refetch: () => {
      void registry.refetch();
      void stats.refetch();
      void purchases.refetch();
    },
    mode: "registry",
  };
}

export function useSupplierPurchases(id: string | null, params: PaginationParams) {
  return useQuery({
    queryKey: queryKeys.suppliers.purchases(id ?? "", params),
    queryFn: () => suppliersApi.purchases(id as string, params),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
    retry: (failureCount, error) => !isSupplierModuleMissing(error) && failureCount < 2,
  });
}

export function useCreateSupplier() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: SupplierPayload) => suppliersApi.create(payload),
    onSuccess: (supplier) => {
      toast.success(`Fornecedor "${supplier.name}" cadastrado.`);
      invalidate([queryKeys.suppliers.all]);
    },
    onError: showError,
  });
}

export function useUpdateSupplier() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<SupplierPayload> }) =>
      suppliersApi.update(id, payload),
    onSuccess: (supplier) => {
      toast.success("Fornecedor atualizado.");
      invalidate([queryKeys.suppliers.all, queryKeys.suppliers.detail(supplier.id)]);
    },
    onError: showError,
  });
}

/** Ativa/inativa. Mesmo endpoint de edicao — o backend nao tem rota propria. */
export function useToggleSupplierStatus() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      suppliersApi.update(id, { isActive }),
    onSuccess: (supplier) => {
      toast.success(
        supplier.isActive
          ? `Fornecedor "${supplier.name}" reativado.`
          : `Fornecedor "${supplier.name}" inativado.`,
      );
      invalidate([queryKeys.suppliers.all, queryKeys.suppliers.detail(supplier.id)]);
    },
    onError: showError,
  });
}

export interface SupplierOptions {
  /** Nomes ATIVOS e distintos, ja ordenados em pt-BR. */
  names: string[];
  /** Nomes de fornecedores inativos — nao selecionaveis, mas reconheciveis. */
  inactiveNames: string[];
  isLoading: boolean;
  mode: "registry" | "derived";
}

/**
 * Nomes de fornecedor para preencher um seletor.
 *
 * O produto guarda o fornecedor como NOME (`product.supplierName`), nao como
 * chave estrangeira — e assim no contrato porque o cadastro de fornecedores
 * nasceu depois do catalogo. Digitado a mao, isso produzia "Distribuidora ABC",
 * "distribuidora abc" e "Distrib. ABC" como tres fornecedores diferentes, e a
 * tela de fornecedores agrupa justamente por esse campo: cada variacao virava
 * uma linha propria, com o historico de compras partido entre elas.
 *
 * Escolher de uma lista fechada nao muda o contrato e resolve o problema na
 * origem. A lista sai do cadastro quando ele existe; senao, dos proprios nomes
 * ja usados no catalogo — que e exatamente o conjunto que a tela de
 * fornecedores enxerga.
 */
export function useSupplierOptions(): SupplierOptions {
  const registry = useSupplierRegistry({ page: 1, limit: 100 });
  const missing = isSupplierModuleMissing(registry.error);
  const derived = useDerivedSuppliers(missing);

  const source = missing ? derived.data : registry.data?.data;

  const { names, inactiveNames } = React.useMemo(() => {
    const active = new Map<string, string>();
    const inactive = new Map<string, string>();

    for (const supplier of source ?? []) {
      const clean = supplier.name.trim();
      if (!clean) continue;
      // Mesma chave da derivacao: acento e caixa nao criam duas entradas.
      const target = supplier.isActive ? active : inactive;
      target.set(supplierKey(clean), clean);
    }

    // Um nome que aparece nos dois lados conta como ativo.
    active.forEach((_value, key) => inactive.delete(key));

    const order = (list: Map<string, string>) =>
      Array.from(list.values()).sort((a, b) => a.localeCompare(b, "pt-BR"));

    return { names: order(active), inactiveNames: order(inactive) };
  }, [source]);

  return {
    names,
    inactiveNames,
    isLoading: missing ? derived.isLoading : registry.isLoading,
    mode: missing ? "derived" : "registry",
  };
}
