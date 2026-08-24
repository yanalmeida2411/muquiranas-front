"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Eye, EyeOff, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { useAuth } from "@/hooks/useAuth";
import { errorMessage } from "@/lib/api/errors";
import { loginSchema, type LoginFormValues } from "@/lib/validations/auth.schema";
import { homeFor } from "@/lib/permissions";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const [showPassword, setShowPassword] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(
    // O client manda ?expired=1 ao derrubar a sessao em um 401.
    searchParams.get("expired") ? "Sua sessão expirou. Entre novamente." : null,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginFormValues) {
    setFormError(null);
    try {
      const user = await login(values);
      // O destino sai do perfil de quem entrou: o vendedor vai direto para o
      // PDV, o administrador para o dashboard. Mandar todo mundo para "/" fazia
      // o vendedor ver a tela de gestao piscar antes de ser redirecionado.
      router.replace(homeFor(user.role));
    } catch (error) {
      // Erro de credencial e inline, nao toast — o foco do usuario ja esta no formulario.
      setFormError(errorMessage(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded border border-danger/20 bg-danger-subtle px-3 py-2.5 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      ) : null}

      <Field label="E-mail" htmlFor="email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          autoFocus
          placeholder="voce@muquiranas.com"
          invalid={Boolean(errors.email)}
          {...register("email")}
        />
      </Field>

      <Field label="Senha" htmlFor="password" error={errors.password?.message}>
        <Input
          id="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          placeholder="••••••••"
          invalid={Boolean(errors.password)}
          suffix={
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="rounded p-1 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          {...register("password")}
        />
      </Field>

      <Button type="submit" variant="primary" className="w-full" size="lg" loading={isSubmitting}>
        {isSubmitting ? null : <LogIn />}
        Entrar
      </Button>
    </form>
  );
}
