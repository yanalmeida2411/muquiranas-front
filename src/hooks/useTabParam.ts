"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Aba controlada pela URL.
 *
 * Existe porque os atalhos do sistema — o banner de alertas do dashboard, os
 * botoes dos insights — apontam para uma aba especifica ("/estoque?tab=alertas").
 * Com a aba em `useState` puro esses links caiam sempre na primeira aba, e o
 * clique parecia nao ter funcionado.
 *
 * O valor tambem volta para a URL quando o usuario troca de aba na mao, entao a
 * tela fica compartilhavel e o botao "voltar" do navegador faz o esperado.
 * Valor desconhecido cai no `fallback` em vez de deixar a pagina em branco.
 */
export function useTabParam(
  key: string,
  fallback: string,
  valid: readonly string[],
  /** Nomes antigos ou vindos do backend que apontam para a mesma aba. */
  aliases: Record<string, string> = {},
) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const raw = (searchParams.get(key) ?? "").toLowerCase();
  const mapped = aliases[raw] ?? raw;
  const value = valid.includes(mapped) ? mapped : fallback;

  const setValue = React.useCallback(
    (next: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next === fallback) params.delete(key);
      else params.set(key, next);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [searchParams, router, pathname, key, fallback],
  );

  return [value, setValue] as const;
}
