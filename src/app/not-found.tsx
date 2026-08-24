import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/layout/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <LogoMark className="h-10 w-10" />
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-text-primary">Página não encontrada</h1>
        <p className="text-sm text-text-secondary">O endereço acessado não existe ou foi movido.</p>
      </div>
      <Button variant="primary" asChild>
        <Link href="/">Voltar ao dashboard</Link>
      </Button>
    </main>
  );
}
