"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { reportsApi } from "@/lib/api/reports";
import { downloadBlob } from "@/lib/utils/download";
import { errorMessage } from "@/lib/api/errors";
import type { ReportKey, ReportParams } from "@/types/report";

/**
 * Gera e baixa o PDF do relatorio.
 * O download so dispara depois que o blob chega inteiro, entao o loading
 * do botao cobre a geracao no backend de ponta a ponta.
 */
export function useGenerateReport() {
  return useMutation({
    mutationFn: ({ key, params }: { key: ReportKey; params?: ReportParams }) =>
      reportsApi.download(key, params),
    onSuccess: ({ blob, filename }) => {
      downloadBlob(blob, filename);
      toast.success(`Relatório gerado: ${filename}`);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
