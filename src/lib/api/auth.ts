import { api } from "./client";
import type { LoginRequest, LoginResponse, User } from "@/types/user";

export const authApi = {
  login: (payload: LoginRequest) => api.postPublic<LoginResponse>("/auth/login", payload),

  refresh: (refreshToken: string) =>
    api.postPublic<LoginResponse>("/auth/refresh", { refreshToken }),

  me: () => api.get<User>("/auth/me"),

  logout: () => api.post<null>("/auth/logout"),
};
