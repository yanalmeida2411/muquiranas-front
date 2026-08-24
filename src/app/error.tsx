"use client";

import { useEffect } from "react";
import { AlertOctagon, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app/error]", error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-subtle text-danger">
        <AlertOctagon className="h-6 w-6" />
      </span>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-text-primary">Algo deu errado</h1>
        <p className="max-w-md text-sm text-text-secondary">{error.message}</p>
      </div>
      <Button variant="primary" onClick={reset}>
        <RotateCcw />
        Tentar novamente
      </Button>
    </main>
  );
}
