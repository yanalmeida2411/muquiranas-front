import { api, toQuery } from "./client";
import { fileDateStamp } from "@/lib/utils/date";
import type { ReportKey, ReportParams } from "@/types/report";

const REPORT_FILENAMES: Record<ReportKey, string> = {
  sales: "relatorio-vendas",
  products: "relatorio-produtos",
  inventory: "relatorio-estoque",
  financial: "relatorio-financeiro",
  customers: "relatorio-clientes",
};

export const reportsApi = {
  /**
   * Baixa o PDF do relatorio.
   * O nome vem do Content-Disposition; o fallback cobre o caso do header
   * nao estar exposto no CORS do backend.
   */
  download: (key: ReportKey, params?: ReportParams) =>
    api.download(
      `/reports/${key}`,
      toQuery(params),
      `${REPORT_FILENAMES[key]}-${fileDateStamp()}.pdf`,
    ),
};
