"use client";

import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api/errors";

/**
 * Helpers compartilhados pelas mutations: toast de erro com a mensagem
 * que o backend devolveu e invalidacao em lote das chaves afetadas.
 */
export function useMutationFeedback() {
  const queryClient = useQueryClient();

  const invalidate = (keys: readonly QueryKey[]) => {
    for (const key of keys) {
      void queryClient.invalidateQueries({ queryKey: key });
    }
  };

  const showError = (error: unknown) => {
    toast.error(errorMessage(error));
  };

  return { queryClient, invalidate, showError };
}
