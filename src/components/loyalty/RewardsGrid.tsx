"use client";

import { Gift, Pencil, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/currency";
import { REWARD_TYPE_LABELS, formatPointsShort } from "@/lib/utils/loyalty";
import type { Reward } from "@/types/loyalty";

interface RewardsGridProps {
  rewards: Reward[];
  isLoading?: boolean;
  canManage: boolean;
  onEdit: (reward: Reward) => void;
  onCreate: () => void;
}

export function RewardsGrid({ rewards, isLoading, canManage, onEdit, onCreate }: RewardsGridProps) {
  if (isLoading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-32 rounded-lg" />
        ))}
      </div>
    );
  }

  if (rewards.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<Gift />}
          title="Nenhuma recompensa cadastrada"
          description="Cadastre o que o cliente pode trocar por pontos — um chopp, uma porção, um desconto."
          action={
            canManage ? (
              <Button variant="primary" onClick={onCreate}>
                <Plus />
                Nova recompensa
              </Button>
            ) : undefined
          }
        />
      </Card>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {rewards.map((reward) => (
        <Card key={reward.id} className={cn("flex flex-col", !reward.isActive && "opacity-60")}>
          <CardContent className="flex flex-1 flex-col gap-2 pt-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-medium text-text-primary">{reward.name}</p>
                <p className="text-xs text-text-muted">{REWARD_TYPE_LABELS[reward.type]}</p>
              </div>
              <Badge variant="accent">{formatPointsShort(reward.pointsCost)}</Badge>
            </div>

            {reward.description ? (
              <p className="line-clamp-2 text-sm text-text-secondary">{reward.description}</p>
            ) : null}

            <p className="text-xs text-text-secondary">{describeReward(reward)}</p>

            <div className="mt-auto flex items-center justify-between gap-2 pt-2">
              <span className="text-xs text-text-muted">
                {reward.stock === null
                  ? "Estoque ilimitado"
                  : reward.stock === 0
                    ? "Esgotada"
                    : `${reward.stock} disponível(is)`}
              </span>

              {canManage ? (
                <Button variant="ghost" size="sm" onClick={() => onEdit(reward)}>
                  <Pencil />
                  Editar
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/** O que o cliente leva de fato, em uma linha. */
function describeReward(reward: Reward): string {
  switch (reward.type) {
    case "PRODUCT":
      return reward.product
        ? `Dá direito a: ${reward.product.name}`
        : "Produto vinculado foi removido do catálogo.";
    case "DISCOUNT":
      return `Desconto de ${formatCurrency(reward.discountValue)} na próxima compra.`;
    case "CUSTOM":
      return "Entrega combinada no balcão.";
  }
}
