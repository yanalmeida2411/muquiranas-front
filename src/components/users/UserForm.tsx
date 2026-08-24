"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useCreateUser, useUpdateUser } from "@/hooks/useUsers";
import { userSchema, type UserFormValues } from "@/lib/validations/user.schema";
import { ALL_ROLES, ROLE_DESCRIPTION, overrideCount } from "@/lib/permissions";
import { ROLE_LABELS } from "@/lib/utils/labels";
import { ApiError } from "@/lib/api/errors";
import type { User } from "@/types/user";

interface UserFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: User | null;
}

const EMPTY: UserFormValues = {
  name: "",
  email: "",
  password: "",
  role: "SELLER",
  isActive: true,
  isCreating: true,
};

export function UserForm({ open, onOpenChange, user }: UserFormProps) {
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const isEditing = Boolean(user);
  const adjustments = overrideCount(user);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: EMPTY,
  });

  React.useEffect(() => {
    if (!open) return;
    reset(
      user
        ? {
            name: user.name,
            email: user.email,
            password: "",
            role: user.role,
            isActive: user.isActive,
            isCreating: false,
          }
        : EMPTY,
    );
  }, [open, user, reset]);

  async function onSubmit(values: UserFormValues) {
    try {
      if (user) {
        await updateUser.mutateAsync({
          id: user.id,
          payload: {
            name: values.name,
            email: values.email,
            role: values.role,
            isActive: values.isActive,
            // Campo em branco = manter a senha atual.
            ...(values.password ? { password: values.password } : {}),
          },
        });
      } else {
        await createUser.mutateAsync({
          name: values.name,
          email: values.email,
          password: values.password,
          role: values.role,
          isActive: values.isActive,
        });
      }
      onOpenChange(false);
    } catch (error) {
      // E-mail repetido volta como 409 — mostra no campo, nao so no toast.
      if (error instanceof ApiError) {
        if (error.code === "DUPLICATE_EMAIL") {
          setError("email", { type: "server", message: error.message });
          return;
        }
        for (const [field, message] of Object.entries(error.fieldErrors())) {
          setError(field as keyof UserFormValues, { type: "server", message });
        }
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar usuário" : "Novo usuário"}</DialogTitle>
          <DialogDescription>
            O perfil define o que a pessoa consegue fazer no sistema.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <Field label="Nome" htmlFor="user-name" required error={errors.name?.message}>
              <Input
                id="user-name"
                autoFocus
                invalid={Boolean(errors.name)}
                {...register("name")}
              />
            </Field>

            <Field label="E-mail" htmlFor="user-email" required error={errors.email?.message}>
              <Input
                id="user-email"
                type="email"
                autoComplete="off"
                invalid={Boolean(errors.email)}
                {...register("email")}
              />
            </Field>

            <Field
              label="Senha"
              htmlFor="user-password"
              required={!isEditing}
              error={errors.password?.message}
              hint={isEditing ? "Deixe em branco para manter a senha atual." : undefined}
            >
              <Input
                id="user-password"
                type="password"
                autoComplete="new-password"
                placeholder={isEditing ? "••••••" : undefined}
                invalid={Boolean(errors.password)}
                {...register("password")}
              />
            </Field>

            <Field label="Perfil" error={errors.role?.message}>
              <Controller
                control={control}
                name="role"
                render={({ field }) => (
                  <RadioGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    className="gap-2"
                    aria-label="Perfil do usuário"
                  >
                    {ALL_ROLES.map((role) => (
                      <label
                        key={role}
                        htmlFor={`role-${role}`}
                        className="flex cursor-pointer gap-3 rounded border border-border p-3 transition-colors hover:bg-surface-hover has-[:checked]:border-accent has-[:checked]:bg-accent-subtle"
                      >
                        <RadioGroupItem value={role} id={`role-${role}`} className="mt-0.5" />
                        <span className="min-w-0 space-y-0.5">
                          <span className="block text-sm font-medium text-text-primary">
                            {ROLE_LABELS[role]}
                          </span>
                          <span className="block text-xs text-text-secondary">
                            {ROLE_DESCRIPTION[role]}
                          </span>
                        </span>
                      </label>
                    ))}
                  </RadioGroup>
                )}
              />
            </Field>

            {/* O delta de permissoes e relativo ao cargo, entao trocar o cargo
                muda o efeito dos ajustes ja salvos. Avisar aqui e mais honesto
                do que descartar em silencio o trabalho do administrador. */}
            {adjustments > 0 ? (
              <p className="rounded border border-border bg-surface-hover px-3 py-2 text-xs text-text-secondary">
                Esta pessoa tem{" "}
                <strong className="text-text-primary">
                  {adjustments} ajuste{adjustments > 1 ? "s" : ""} individual
                  {adjustments > 1 ? "is" : ""} de permissão
                </strong>
                . Trocar o cargo mantém os ajustes — confira em{" "}
                <strong className="text-text-primary">Permissões</strong> depois de salvar.
              </p>
            ) : null}

            <div className="flex items-center justify-between rounded border border-border p-3">
              <div className="min-w-0">
                <Label htmlFor="user-active">Usuário ativo</Label>
                <p className="text-xs text-text-secondary">
                  Desativado, não consegue entrar — mas o histórico de vendas continua intacto.
                </p>
              </div>
              <Controller
                control={control}
                name="isActive"
                render={({ field }) => (
                  <Switch id="user-active" checked={field.value} onCheckedChange={field.onChange} />
                )}
              />
            </div>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={isSubmitting}>
              {isSubmitting ? null : <Save />}
              {isEditing ? "Salvar" : "Criar usuário"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
