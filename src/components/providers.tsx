"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { createQueryClient } from "@/lib/queryClient";
import { setUnauthorizedHandler } from "@/lib/api/token";
import { useAuthStore } from "@/store/authStore";
import { applyTheme, useUIStore } from "@/store/uiStore";

/**
 * Mantem a classe `dark` do documento em dia com o store.
 *
 * O primeiro paint ja veio certo do script inline do layout; este efeito cobre
 * os dois momentos seguintes: quando o `persist` termina de reidratar e quando
 * o usuario troca o tema no header.
 *
 * A ordem importa. Aplicar o valor do store direto na montagem produziria uma
 * piscada ao contrario — antes da reidratacao o store ainda responde o padrao
 * ("light"), e a tela de quem salvou escuro clarearia por um frame antes de
 * voltar. Por isso: se ja hidratou, aplica; se nao, espera o `onFinishHydration`.
 */
function useThemeSync() {
  useEffect(() => {
    if (useUIStore.persist.hasHydrated()) {
      applyTheme(useUIStore.getState().theme);
    }

    const stopHydration = useUIStore.persist.onFinishHydration((state) => applyTheme(state.theme));
    const stopChanges = useUIStore.subscribe((state) => applyTheme(state.theme));

    return () => {
      stopHydration();
      stopChanges();
    };
  }, []);
}

export function Providers({ children }: { children: React.ReactNode }) {
  // Um client por montagem do app; nunca no escopo do modulo (vazaria entre requests no SSR).
  const [queryClient] = useState(() => createQueryClient());
  const router = useRouter();
  const pathname = usePathname();
  const setUser = useAuthStore((state) => state.setUser);

  useThemeSync();

  // Evita empilhar varios redirects quando muitas queries tomam 401 juntas.
  const redirecting = useRef(false);

  useEffect(() => {
    redirecting.current = false;
  }, [pathname]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      queryClient.clear();
      if (redirecting.current) return;
      redirecting.current = true;
      if (!window.location.pathname.startsWith("/login")) {
        router.replace("/login?expired=1");
      }
    });

    return () => setUnauthorizedHandler(null);
  }, [router, setUser, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300} skipDelayDuration={100}>
        {children}
        <Toaster />
      </TooltipProvider>
      {process.env.NODE_ENV === "development" ? (
        <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
      ) : null}
    </QueryClientProvider>
  );
}
