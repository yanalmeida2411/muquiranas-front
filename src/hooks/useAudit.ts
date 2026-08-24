"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { auditApi } from "@/lib/api/audit";
import { queryKeys } from "@/lib/queryKeys";
import type { AuditListParams } from "@/types/audit";

export function useAuditLogs(params: AuditListParams) {
  return useQuery({
    queryKey: queryKeys.audit.list(params),
    queryFn: () => auditApi.list(params),
    placeholderData: keepPreviousData,
  });
}
