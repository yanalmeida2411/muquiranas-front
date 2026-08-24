"use client";

import * as React from "react";
import {
  Banknote,
  Boxes,
  Download,
  FileText,
  Package,
  Receipt,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { RequireCapability } from "@/components/auth/RequireCapability";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/common/DateRangePicker";
import { Field } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePeriodRange } from "@/hooks/usePeriodRange";
import { useGenerateReport } from "@/hooks/useReports";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from "@/lib/utils/labels";
import { formatRangeLabel } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";
import type { PaymentMethod } from "@/types/common";
import { CashReportLauncher } from "@/components/reports/CashReportLauncher";
import { SuppliersReportLauncher } from "@/components/reports/SuppliersReportLauncher";
import type { ReportKey } from "@/types/report";

/**
 * Os relatorios saem por dois caminhos, e o cartao diz qual.
 *
 * - `server`: o backend monta o PDF e o navegador baixa. Foi assim que os cinco
 *   primeiros nasceram, e continua sendo o caminho deles.
 * - `preview`: o front monta a folha A4 com os dados que ja tem e imprime pelo
 *   navegador ("Salvar como PDF"), que e o mesmo mecanismo do relatorio
 *   individual de fornecedor e do cupom da venda.
 *
 * Caixas e fornecedores entraram por `preview` de proposito: os dois saem de
 * endpoints que ja existem (`/cash-registers`, `/suppliers`), entao o relatorio
 * ficou pronto sem esperar rota nova — e ganharam a previa na tela, que os
 * relatorios do servidor nao tem: la o operador so descobre o que pediu depois
 * que o arquivo baixa.
 */
type ReportChannel = "server" | "preview";

interface ReportDefinition {
  key: ReportKey | "cash" | "suppliers";
  channel: ReportChannel;
  title: string;
  description: string;
  icon: LucideIcon;
  /** Relatorios sem recorte de data ignoram o seletor de periodo. */
  usesPeriod: boolean;
  usesPaymentMethod?: boolean;
}

const REPORTS: ReportDefinition[] = [
  {
    key: "sales",
    channel: "server",
    title: "Relatório de Vendas",
    description: "Todas as vendas do período, com totais por forma de pagamento.",
    icon: Receipt,
    usesPeriod: true,
    usesPaymentMethod: true,
  },
  {
    key: "financial",
    channel: "server",
    title: "Relatório Financeiro",
    description: "Receitas, custos, despesas e resultado do período.",
    icon: Wallet,
    usesPeriod: true,
  },
  {
    key: "inventory",
    channel: "server",
    title: "Relatório de Estoque",
    description: "Posição atual, valor imobilizado e movimentações.",
    icon: Boxes,
    usesPeriod: true,
  },
  {
    key: "products",
    channel: "server",
    title: "Relatório de Produtos",
    description: "Catálogo completo com preços, margens e situação.",
    icon: Package,
    usesPeriod: false,
  },
  {
    key: "customers",
    channel: "server",
    title: "Relatório de Clientes",
    description: "Clientes cadastrados e o que cada um consumiu.",
    icon: Users,
    usesPeriod: true,
  },
  {
    key: "cash",
    channel: "preview",
    title: "Relatório de Caixas",
    description: "Turnos do período, com abertura, fechamento e totais por forma de pagamento.",
    icon: Banknote,
    usesPeriod: true,
  },
  {
    key: "suppliers",
    channel: "preview",
    title: "Relatório de Fornecedores",
    description: "Todos os fornecedores, com contato, última compra e total comprado.",
    icon: Truck,
    usesPeriod: false,
  },
];

export default function RelatoriosPage() {
  return (
    <RequireCapability capability="reports.generate">
      <RelatoriosContent />
    </RequireCapability>
  );
}

function RelatoriosContent() {
  const { range, setRange, params } = usePeriodRange("month");
  const [selected, setSelected] = React.useState<ReportDefinition | null>(null);
  const [launcher, setLauncher] = React.useState<"cash" | "suppliers" | null>(null);
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod | "all">("all");

  const generateReport = useGenerateReport();

  /** Abre o caminho certo do cartao: previa no front, ou download do servidor. */
  function handleOpen(report: ReportDefinition) {
    if (report.channel === "preview") {
      setLauncher(report.key as "cash" | "suppliers");
      return;
    }
    setPaymentMethod("all");
    setSelected(report);
  }

  function handleGenerate() {
    if (!selected || selected.channel !== "server") return;

    generateReport.mutate(
      {
        key: selected.key as ReportKey,
        params: {
          ...(selected.usesPeriod ? params : {}),
          ...(selected.usesPaymentMethod && paymentMethod !== "all" ? { paymentMethod } : {}),
        },
      },
      { onSuccess: () => setSelected(null) },
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Relatórios"
        description="Gere um PDF pronto para imprimir ou arquivar."
        actions={<DateRangePicker value={range} onChange={setRange} clearable={false} />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {REPORTS.map((report) => {
          const Icon = report.icon;
          return (
            <Card
              key={report.key}
              className={cn(
                "group cursor-pointer transition-colors hover:border-accent/40 hover:bg-surface-hover",
              )}
              onClick={() => handleOpen(report)}
            >
              <CardContent className="flex h-full flex-col gap-3 pt-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-subtle text-accent">
                  <Icon className="h-5 w-5" />
                </span>

                <div className="flex-1">
                  <h2 className="text-base font-semibold text-text-primary">{report.title}</h2>
                  <p className="mt-1 text-sm text-text-secondary">{report.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-muted">
                  <span>
                    {report.usesPeriod ? formatRangeLabel(range) : "Sem recorte de período"}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {report.channel === "preview" ? "Prévia e impressão" : "PDF do servidor"}
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>{selected?.title}</DialogTitle>
            <DialogDescription>
              Confirme os filtros antes de gerar. O download começa automaticamente.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-4">
            {selected?.usesPeriod ? (
              <Field label="Período" hint="Alterado no seletor do topo da página">
                <div className="flex h-[38px] items-center rounded border border-border bg-surface-hover px-3 text-sm text-text-primary">
                  <span className="tabular">{formatRangeLabel(range)}</span>
                </div>
              </Field>
            ) : (
              <p className="text-sm text-text-secondary">
                Este relatório considera todo o catálogo, sem recorte de data.
              </p>
            )}

            {selected?.usesPaymentMethod ? (
              <Field label="Forma de pagamento">
                <Select
                  value={paymentMethod}
                  onValueChange={(value) => setPaymentMethod(value as PaymentMethod | "all")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    {PAYMENT_METHODS.map((method) => (
                      <SelectItem key={method} value={method}>
                        {PAYMENT_METHOD_LABELS[method]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            ) : null}
          </DialogBody>

          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setSelected(null)}
              disabled={generateReport.isPending}
            >
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleGenerate} loading={generateReport.isPending}>
              {generateReport.isPending ? null : <Download />}
              {generateReport.isPending ? "Gerando PDF..." : "Gerar PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CashReportLauncher
        open={launcher === "cash"}
        onOpenChange={(open) => !open && setLauncher(null)}
        range={range}
        params={params}
      />

      <SuppliersReportLauncher
        open={launcher === "suppliers"}
        onOpenChange={(open) => !open && setLauncher(null)}
      />

      <Card>
        <CardContent className="flex items-start gap-3 pt-5">
          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
          <p className="text-sm text-text-secondary">
            Os relatórios marcados como{" "}
            <strong className="text-text-primary">PDF do servidor</strong> são gerados pela API e
            baixados com autenticação — se o download não iniciar, verifique se o navegador está
            bloqueando downloads automáticos desta página. Os marcados como{" "}
            <strong className="text-text-primary">prévia e impressão</strong> abrem a folha na tela;
            o PDF sai por “Salvar como PDF” no diálogo de impressão.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
