"use client";

import * as React from "react";
import Link from "next/link";
import { Gift, Plus, Settings2, Trophy } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/common/EmptyState";
import { QueryError } from "@/components/common/QueryError";
import { RequireCapability } from "@/components/auth/RequireCapability";
import { RewardForm } from "@/components/loyalty/RewardForm";
import { RewardsGrid } from "@/components/loyalty/RewardsGrid";
import { RedemptionsTable } from "@/components/loyalty/RedemptionsTable";
import { LoyaltyLedger } from "@/components/loyalty/LoyaltyLedger";
import { useAuth } from "@/hooks/useAuth";
import { useLoyaltyConfig, useLoyaltyRanking, useRewards } from "@/hooks/useLoyalty";
import { describeEarnRule, describeExpiryRule, formatPointsShort } from "@/lib/utils/loyalty";
import type { Reward } from "@/types/loyalty";

export default function FidelidadePage() {
  return (
    <RequireCapability capability="loyalty.operate">
      <FidelidadeContent />
    </RequireCapability>
  );
}

function FidelidadeContent() {
  const { can } = useAuth();
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Reward | null>(null);

  const config = useLoyaltyConfig();
  const canConfigure = can("loyalty.configure");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fidelidade"
        description="Pontos, recompensas e resgates."
        actions={
          canConfigure ? (
            <>
              <Button variant="secondary" asChild>
                <Link href="/configuracoes#fidelidade">
                  <Settings2 />
                  Regras
                </Link>
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <Plus />
                Nova recompensa
              </Button>
            </>
          ) : null
        }
      />

      {/* Programa desligado e um estado, nao um erro: a tela explica e para por aqui. */}
      {config.isLoading ? (
        <Skeleton className="h-20 rounded-lg" />
      ) : config.data && !config.data.enabled ? (
        <Card className="border-warning/30 bg-warning/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
            <div className="min-w-0">
              <p className="font-medium text-text-primary">Programa de pontos desligado</p>
              <p className="text-sm text-text-secondary">
                Nenhuma venda está gerando pontos. Ative em Configurações para começar.
              </p>
            </div>
            {canConfigure ? (
              <Button variant="secondary" asChild>
                <Link href="/configuracoes#fidelidade">Ativar programa</Link>
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <Card className="border-border bg-surface-hover">
          <CardContent className="pt-5">
            <p className="text-sm text-text-primary">{describeEarnRule(config.data)}</p>
            <p className="mt-0.5 text-sm text-text-secondary">{describeExpiryRule(config.data)}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Tabs defaultValue="recompensas">
          <TabsList>
            <TabsTrigger value="recompensas">Recompensas</TabsTrigger>
            <TabsTrigger value="resgates">Resgates</TabsTrigger>
            <TabsTrigger value="extrato">Extrato de pontos</TabsTrigger>
          </TabsList>

          <TabsContent value="recompensas" className="mt-4">
            <RewardsCatalog
              canManage={canConfigure}
              onEdit={(reward) => {
                setEditing(reward);
                setFormOpen(true);
              }}
              onCreate={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            />
          </TabsContent>

          <TabsContent value="resgates" className="mt-4">
            <RedemptionsTable />
          </TabsContent>

          <TabsContent value="extrato" className="mt-4">
            <LoyaltyLedger />
          </TabsContent>
        </Tabs>

        <LoyaltyRanking />
      </div>

      <RewardForm open={formOpen} onOpenChange={setFormOpen} reward={editing} />
    </div>
  );
}

function RewardsCatalog({
  canManage,
  onEdit,
  onCreate,
}: {
  canManage: boolean;
  onEdit: (reward: Reward) => void;
  onCreate: () => void;
}) {
  const { data, isLoading, isError, error, refetch } = useRewards({ page: 1, limit: 50 });

  if (isError) {
    return (
      <Card>
        <QueryError error={error} onRetry={() => void refetch()} />
      </Card>
    );
  }

  return (
    <RewardsGrid
      rewards={data?.data ?? []}
      isLoading={isLoading}
      canManage={canManage}
      onEdit={onEdit}
      onCreate={onCreate}
    />
  );
}

/** Quem mais acumula pontos — o ranking que o dono usa para reconhecer cliente. */
function LoyaltyRanking() {
  const { data, isLoading, isError, error, refetch } = useLoyaltyRanking(10);

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-text-muted" />
          Ranking de pontos
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1">
        {isError ? (
          <QueryError error={error} onRetry={() => void refetch()} compact />
        ) : isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-10 rounded" />
            ))}
          </div>
        ) : (data?.length ?? 0) === 0 ? (
          <EmptyState
            icon={<Gift />}
            title="Ninguém pontuou ainda"
            description="Os clientes aparecem aqui assim que a primeira compra gerar pontos."
            compact
          />
        ) : (
          <ol className="space-y-1">
            {data?.map((item, index) => (
              <li key={item.customerId}>
                <Link
                  href={`/clientes/${item.customerId}`}
                  className="flex items-center gap-3 rounded px-2 py-1.5 transition-colors hover:bg-surface-hover"
                >
                  <span className="tabular w-5 shrink-0 text-sm text-text-muted">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-text-primary">
                    {item.customerName}
                  </span>
                  <Badge variant={index === 0 ? "accent" : "neutral"}>
                    {formatPointsShort(item.balance)}
                  </Badge>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
