import { api, toQuery } from "./client";
import type { PaginatedResponse } from "@/types/api";
import type { AuditLog, AuditListParams } from "@/types/audit";

export const auditApi = {
  list: (params?: AuditListParams): Promise<PaginatedResponse<AuditLog>> =>
    api.getPaginated<AuditLog>("/audit", toQuery(params)),
};

export type { AuditLog, AuditListParams };
