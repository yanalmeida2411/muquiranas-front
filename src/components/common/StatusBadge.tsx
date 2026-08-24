import { AlertTriangle, Ban, CheckCircle2, CircleDot, Clock, PackageX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SALE_STATUS_LABELS, STOCK_STATUS_LABELS, TAB_STATUS_LABELS } from "@/lib/utils/labels";
import type { StockStatus } from "@/types/common";
import type { SaleStatus } from "@/types/sale";
import type { TabStatus } from "@/types/tab";

export function SaleStatusBadge({ status }: { status: SaleStatus }) {
  if (status === "COMPLETED") {
    return (
      <Badge variant="success">
        <CheckCircle2 />
        {SALE_STATUS_LABELS.COMPLETED}
      </Badge>
    );
  }
  if (status === "CANCELLED") {
    return (
      <Badge variant="danger">
        <Ban />
        {SALE_STATUS_LABELS.CANCELLED}
      </Badge>
    );
  }
  return (
    <Badge variant="warning">
      <Clock />
      {SALE_STATUS_LABELS.PENDING}
    </Badge>
  );
}

export function TabStatusBadge({ status }: { status: TabStatus }) {
  if (status === "OPEN") {
    return (
      <Badge variant="accent">
        <CircleDot />
        {TAB_STATUS_LABELS.OPEN}
      </Badge>
    );
  }
  if (status === "CLOSED") {
    return (
      <Badge variant="success">
        <CheckCircle2 />
        {TAB_STATUS_LABELS.CLOSED}
      </Badge>
    );
  }
  return (
    <Badge variant="danger">
      <Ban />
      {TAB_STATUS_LABELS.CANCELLED}
    </Badge>
  );
}

export function StockStatusBadge({ status }: { status: StockStatus }) {
  if (status === "OUT") {
    return (
      <Badge variant="danger">
        <PackageX />
        {STOCK_STATUS_LABELS.OUT}
      </Badge>
    );
  }
  if (status === "LOW") {
    return (
      <Badge variant="warning">
        <AlertTriangle />
        {STOCK_STATUS_LABELS.LOW}
      </Badge>
    );
  }
  return <Badge variant="neutral">{STOCK_STATUS_LABELS.OK}</Badge>;
}

export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return isActive ? (
    <Badge variant="success">Ativo</Badge>
  ) : (
    <Badge variant="neutral">Inativo</Badge>
  );
}
