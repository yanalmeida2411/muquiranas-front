"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { settingsApi } from "@/lib/api/settings";
import { queryKeys } from "@/lib/queryKeys";
import { useMutationFeedback } from "./useToastMutation";
import type { SettingsPayload } from "@/types/settings";

export function useSettings() {
  return useQuery({
    queryKey: queryKeys.settings.all,
    queryFn: () => settingsApi.get(),
    staleTime: 10 * 60_000,
  });
}

export function useUpdateSettings() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: SettingsPayload) => settingsApi.update(payload),
    onSuccess: () => {
      toast.success("Configurações salvas.");
      invalidate([queryKeys.settings.all, queryKeys.dashboard.all]);
    },
    onError: showError,
  });
}
