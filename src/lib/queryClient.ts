import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./api/errors";

/**
 * Nao adianta repetir uma requisicao que falhou por regra de negocio
 * ou por sessao expirada — so 5xx e erro de rede merecem retry.
 */
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false;
  if (error instanceof ApiError) {
    if (error.code === "NETWORK_ERROR") return true;
    return error.status >= 500;
  }
  return false;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        // O PDV fica aberto a noite inteira; refetch ao voltar para a aba
        // garante estoque atualizado sem o operador recarregar a pagina.
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        staleTime: 30_000,
        gcTime: 5 * 60_000,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
