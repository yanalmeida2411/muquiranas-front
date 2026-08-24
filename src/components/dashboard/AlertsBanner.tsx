"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, Ban, CalendarClock, PackageX } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import { formatInteger } from "@/lib/utils/currency";
import type { AlertType, DashboardAlerts } from "@/types/dashboard";

interface AlertEntry {
  type: AlertType;
  count: number;
  label: string;
  icon: React.ElementType;
  tone: "warning" | "danger";
  href: string;
}

interface AlertsBannerProps {
  alerts: DashboardAlerts | undefined;
}

/**
 * Resumo de pendencias de estoque.
 * Some por completo quando nao ha nada — um banner vazio so ocupa espaco.
 */
export function AlertsBanner({ alerts }: AlertsBannerProps) {
  if (!alerts) return null;

  const entries = (
    [
      {
        type: "OUT_OF_STOCK",
        count: alerts.outOfStockCount,
        label: "sem estoque",
        icon: PackageX,
        tone: "danger",
        href: "/estoque?tab=alertas",
      },
      {
        type: "EXPIRED",
        count: alerts.expiredCount,
        label: "vencidos",
        icon: Ban,
        tone: "danger",
        href: "/estoque?tab=alertas",
      },
      {
        type: "LOW_STOCK",
        count: alerts.lowStockCount,
        label: "com estoque baixo",
        icon: AlertTriangle,
        tone: "warning",
        href: "/estoque?tab=alertas",
      },
      {
        type: "EXPIRING_SOON",
        count: alerts.expiringSoonCount,
        label: `vencendo em ${alerts.expiryAlertDays} dias`,
        icon: CalendarClock,
        tone: "warning",
        href: "/estoque?tab=alertas",
      },
    ] satisfies AlertEntry[]
  ).filter((entry) => entry.count > 0);

  if (entries.length === 0) return null;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {entries.map((entry) => {
        const Icon = entry.icon;
        return (
          <Card
            key={entry.type}
            className={cn(
              "transition-colors",
              entry.tone === "danger"
                ? "border-danger/25 bg-danger-subtle/50 hover:border-danger/40"
                : "border-warning/25 bg-warning-subtle/50 hover:border-warning/40",
            )}
          >
            <Link href={entry.href} className="flex items-center gap-3 px-4 py-3">
              <Icon
                className={cn(
                  "h-5 w-5 shrink-0",
                  entry.tone === "danger" ? "text-danger" : "text-warning",
                )}
              />
              <p className="min-w-0 flex-1 text-sm text-text-primary">
                <span className="tabular font-semibold">{formatInteger(entry.count)}</span>{" "}
                <span className="text-text-secondary">
                  {entry.count === 1 ? "produto" : "produtos"} {entry.label}
                </span>
              </p>
              <ArrowRight className="h-4 w-4 shrink-0 text-text-muted" />
            </Link>
          </Card>
        );
      })}
    </div>
  );
}
