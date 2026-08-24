import { api } from "./client";
import type { Settings, SettingsPayload } from "@/types/settings";

export const settingsApi = {
  get: () => api.get<Settings>("/settings"),
  update: (payload: SettingsPayload) => api.patch<Settings>("/settings", payload),
};
