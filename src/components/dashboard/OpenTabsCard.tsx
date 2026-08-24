"use client";

import Link from "next/link";
import { ArrowUpRight, NotepadText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils/currency";
import { formatElapsed } from "@/lib/utils/date";
import { TAB_TYPE_LABELS } from "@/lib/utils/labels";
import type { TabSummary } from "@/types/tab";

interface OpenTabsCardProps {
  summary: TabSummary | undefined;
  /** O modulo de comandas ainda nao existe no backend. */
  unavailable?: boolean;
}

export function OpenTabsCard({ summary, unavailable }: OpenTabsCardProps) {
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Comandas abertas</CardTitle>
          <p className="mt-0.5 text-sm text-text-secondary">
            {summary && summary.openCount > 0
              ? `${formatCurrency(summary.openTotal)} em aberto`
              : "Contas em andamento no salão"}
          </p>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/comandas">
            Ver todas
            <ArrowUpRight />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="px-0 pb-0">
        {unavailable ? (
          <EmptyState
            icon={<NotepadText />}
            title="Módulo indisponível"
            description="O endpoint de comandas ainda não foi publicado pelo backend."
            compact
          />
        ) : !summary || summary.tabs.length === 0 ? (
          <EmptyState
            icon={<NotepadText />}
            title="Nenhuma comanda aberta"
            description="Abra uma comanda para lançar itens ao longo do atendimento."
            compact
          />
        ) : (
          <ul>
            {summary.tabs.slice(0, 5).map((tab) => (
              <li key={tab.id} className="border-t border-border/50">
                <Link
                  href={`/comandas/${tab.id}`}
                  className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-surface-hover"
                >
                  <Badge variant="outline">{TAB_TYPE_LABELS[tab.type]}</Badge>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-text-primary">{tab.label}</span>
                    <span className="block text-xs text-text-muted">
                      {tab.itemCount} {tab.itemCount === 1 ? "item" : "itens"} ·{" "}
                      {formatElapsed(tab.openedAt)}
                    </span>
                  </span>

                  <span className="tabular shrink-0 text-sm font-medium text-text-primary">
                    {formatCurrency(tab.total)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
