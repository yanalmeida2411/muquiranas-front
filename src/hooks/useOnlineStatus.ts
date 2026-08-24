"use client";

import * as React from "react";
import { API_URL } from "@/lib/api/client";

export type ConnectionStatus = "online" | "offline" | "checking";

/**
 * Estado da conexão com o SERVIDOR, não com a internet.
 *
 * `navigator.onLine` só sabe se existe uma interface de rede ativa: num bar com
 * Wi-Fi ligado e roteador sem link, ele responde `true` e o operador acha que
 * está tudo bem. Por isso os eventos do navegador são apenas o gatilho rápido, e
 * a verdade vem de um ping no `/health` da API.
 *
 * O ping é barato e não autenticado. O intervalo é assimétrico de propósito:
 * enquanto está offline, sonda com frequência para voltar rápido; enquanto está
 * online, sonda devagar para não gerar tráfego a noite inteira.
 */
export function useOnlineStatus() {
  const [status, setStatus] = React.useState<ConnectionStatus>("checking");
  const [lastCheckedAt, setLastCheckedAt] = React.useState<Date | null>(null);

  const check = React.useCallback(async () => {
    // Sem interface de rede não vale gastar um fetch que vai falhar.
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setStatus("offline");
      setLastCheckedAt(new Date());
      return false;
    }

    // O /health fica fora do prefixo /api/v1 — subir um nível resolve.
    const healthUrl = `${API_URL.replace(/\/api\/v1\/?$/, "")}/health`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const response = await fetch(healthUrl, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const online = response.ok;
      setStatus(online ? "online" : "offline");
      setLastCheckedAt(new Date());
      return online;
    } catch {
      setStatus("offline");
      setLastCheckedAt(new Date());
      return false;
    }
  }, []);

  React.useEffect(() => {
    void check();

    const handleOnline = () => void check();
    const handleOffline = () => setStatus("offline");

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [check]);

  // Intervalo adaptativo: 10s tentando voltar, 60s em operação normal.
  React.useEffect(() => {
    const interval = setInterval(() => void check(), status === "offline" ? 10_000 : 60_000);
    return () => clearInterval(interval);
  }, [status, check]);

  return {
    status,
    isOnline: status === "online",
    isOffline: status === "offline",
    lastCheckedAt,
    check,
  };
}
