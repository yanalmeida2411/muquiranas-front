import type { UserPermissions } from "@/lib/permissions";
import type { PaginationParams } from "./api";
import type { Role } from "./common";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  /**
   * Ajuste individual sobre o cargo — o delta descrito em lib/permissions.ts.
   * Ausente significa "segue exatamente o cargo", que e o estado de todo
   * usuario criado antes desta funcionalidade. Ver CONTRACT-DELTA-PERMISSOES.md.
   */
  permissions?: UserPermissions | null;
  createdAt: string;
  updatedAt: string;
}

/** Referencia enxuta de usuario embutida em outros recursos. */
export interface UserRef {
  id: string;
  name: string;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  role: Role;
  isActive?: boolean;
  permissions?: UserPermissions;
}

/** Body parcial. `password` so viaja quando o admin decide trocar a senha. */
export interface UpdateUserPayload {
  name?: string;
  email?: string;
  password?: string;
  role?: Role;
  isActive?: boolean;
  /** Substitui o delta inteiro. `{ granted: [], revoked: [] }` volta ao cargo. */
  permissions?: UserPermissions;
}

export interface UserListParams extends PaginationParams {
  search?: string;
  role?: Role;
  /** Query param minusculo, conforme o contrato. */
  status?: "active" | "inactive";
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  /** Segundos ate o accessToken expirar. */
  expiresIn: number;
  user: User;
}
