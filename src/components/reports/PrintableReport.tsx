"use client";

import * as React from "react";
import { formatDateTime } from "@/lib/utils/date";
import { formatDocument, formatPhone } from "@/lib/utils/masks";
import type { Settings } from "@/types/settings";

interface PrintableReportProps {
  /** Titulo do relatorio — vai no topo da primeira folha. */
  title: string;
  /** A quem o relatorio se refere ("Distribuidora São Jorge"). */
  subject?: string;
  settings?: Settings | null;
  /** Momento da geracao. Recebido de fora para a previa nao piscar a cada render. */
  generatedAt: Date;
  children: React.ReactNode;
}

/**
 * Folha A4 imprimivel — o caminho de PDF do sistema.
 *
 * Quem "gera o PDF" e o proprio navegador, pelo "Salvar como PDF" do dialogo de
 * impressao. E o mesmo mecanismo que o cupom da venda ja usa (esconder a
 * aplicacao e revelar uma raiz marcada), so que com geometria de folha em vez
 * de bobina. Nao entra biblioteca de PDF no bundle para desenhar tabela que o
 * HTML ja desenha, e o resultado sai com o texto selecionavel e pesquisavel, o
 * que um PDF gerado por canvas nao da.
 *
 * A regra `@page` viaja aqui dentro de proposito: ela nao aceita seletor, e o
 * padrao do globals.css e a bobina de 72mm (o que mais se imprime num bar).
 * Como esta folha de estilo entra no documento depois, ela vence no cascata
 * enquanto o relatorio esta montado — e some junto com ele.
 *
 * A paginacao e do navegador. O que o componente faz e dizer o que NAO pode ser
 * partido: `data-report-break-avoid` num bloco, e `thead` repetido no topo de
 * cada folha (regra em globals.css).
 */
export function PrintableReport({
  title,
  subject,
  settings,
  generatedAt,
  children,
}: PrintableReportProps) {
  const storeName = settings?.storeName || "Muquiranas Bar";

  return (
    <>
      <style>{"@page { size: A4; margin: 14mm 12mm; }"}</style>

      <div
        data-report-root
        className="mx-auto w-full max-w-[210mm] bg-white p-8 text-[13px] leading-normal text-black print:p-0"
      >
        <header className="flex items-start justify-between gap-6 border-b-2 border-black pb-3">
          <div className="min-w-0">
            <p className="text-lg font-bold uppercase tracking-wide">{storeName}</p>
            <div className="mt-0.5 space-y-0.5 text-[11px] text-neutral-700">
              {settings?.storeDocument ? (
                <p>CNPJ {formatDocument(settings.storeDocument)}</p>
              ) : null}
              {settings?.storeAddress ? <p>{settings.storeAddress}</p> : null}
              {settings?.storePhone ? <p>Tel. {formatPhone(settings.storePhone)}</p> : null}
            </div>
          </div>

          <div className="shrink-0 text-right">
            <p className="text-sm font-semibold uppercase">{title}</p>
            {subject ? <p className="text-[12px] text-neutral-700">{subject}</p> : null}
            <p className="mt-1 text-[10px] text-neutral-600">
              Gerado em {formatDateTime(generatedAt)}
            </p>
          </div>
        </header>

        <main className="space-y-5 pt-4">{children}</main>

        <footer className="mt-6 border-t border-neutral-300 pt-2 text-[10px] text-neutral-600">
          Documento de controle interno, sem valor fiscal. Emitido por {storeName}.
        </footer>
      </div>
    </>
  );
}

/** Titulo de secao dentro do relatorio. */
export function ReportSection({
  title,
  children,
  breakBefore,
}: {
  title: string;
  children: React.ReactNode;
  /** Comeca uma folha nova. Use quando a secao e longa e nao deve ficar orfa. */
  breakBefore?: boolean;
}) {
  return (
    <section {...(breakBefore ? { "data-report-page-break": "" } : {})}>
      <h2 className="mb-2 border-b border-neutral-300 pb-1 text-[12px] font-bold uppercase tracking-wide">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Par rotulo/valor das fichas de dados. */
export function ReportField({
  label,
  value,
  wide,
}: {
  label: string;
  value: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-[10px] uppercase tracking-wide text-neutral-600">{label}</dt>
      <dd className="text-[12px]">{value || "—"}</dd>
    </div>
  );
}

/** Numero em destaque do bloco de resumo. */
export function ReportStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-neutral-300 px-3 py-2">
      <p className="text-[10px] uppercase tracking-wide text-neutral-600">{label}</p>
      <p className="tabular text-[14px] font-semibold">{value}</p>
    </div>
  );
}

/**
 * Tabela do relatorio.
 *
 * O `thead` vira cabecalho de grupo na impressao (regra em globals.css), entao
 * uma tabela que atravessa tres folhas repete os titulos das colunas em todas —
 * sem isso, a segunda pagina vira uma lista de numeros sem legenda.
 */
export function ReportTable({
  head,
  children,
}: {
  head: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr className="border-b border-neutral-400 text-left">{head}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
