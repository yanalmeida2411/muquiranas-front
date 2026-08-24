import { api, toQuery } from "./client";
import type { PaginatedResponse } from "@/types/api";
import type { CreateUserPayload, UpdateUserPayload, User, UserListParams } from "@/types/user";

/** Todas as rotas de /users exigem perfil ADMIN — um SELLER recebe 403. */
export const usersApi = {
  list: (params?: UserListParams): Promise<PaginatedResponse<User>> =>
    api.getPaginated<User>("/users", toQuery(params)),

  get: (id: string) => api.get<User>(`/users/${id}`),

  create: (payload: CreateUserPayload) => api.post<User>("/users", payload),

  update: (id: string, payload: UpdateUserPayload) => api.patch<User>(`/users/${id}`, payload),

  /** Soft delete: o backend apenas marca isActive=false. */
  remove: (id: string) => api.delete<{ message: string }>(`/users/${id}`),
};
