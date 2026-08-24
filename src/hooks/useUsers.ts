"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { usersApi } from "@/lib/api/users";
import { queryKeys } from "@/lib/queryKeys";
import { useMutationFeedback } from "./useToastMutation";
import { overrideCount, type UserPermissions } from "@/lib/permissions";
import type { CreateUserPayload, UpdateUserPayload, User, UserListParams } from "@/types/user";

export function useUsers(params: UserListParams) {
  return useQuery({
    queryKey: queryKeys.users.list(params),
    queryFn: () => usersApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useCreateUser() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: CreateUserPayload) => usersApi.create(payload),
    onSuccess: (user) => {
      toast.success(`Usuário "${user.name}" criado.`);
      invalidate([queryKeys.users.all]);
    },
    onError: showError,
  });
}

export function useUpdateUser() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateUserPayload }) =>
      usersApi.update(id, payload),
    onSuccess: (user) => {
      toast.success(`Usuário "${user.name}" atualizado.`);
      invalidate([queryKeys.users.all]);
    },
    onError: showError,
  });
}

/**
 * Desativa o usuário (soft delete no backend).
 * O histórico de vendas dele precisa continuar íntegro, então nada é apagado.
 */
export function useDeactivateUser() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (id: string) => usersApi.remove(id),
    onSuccess: () => {
      toast.success("Usuário desativado. O histórico de vendas foi preservado.");
      invalidate([queryKeys.users.all]);
    },
    onError: showError,
  });
}

/**
 * Salva o ajuste individual de permissoes.
 *
 * Usa o mesmo PATCH /users/:id da edicao — permissao e atributo do usuario, nao
 * um recurso a parte. O que este hook acrescenta e a CONFERENCIA da resposta:
 * se o backend devolver o usuario sem o campo `permissions` depois de a tela
 * ter mandado um ajuste, ele ignorou o campo, e o administrador precisa saber
 * disso na hora. Um "salvo com sucesso" sobre uma permissao que nao foi
 * aplicada e pior do que um erro: a tela passa a esconder botao que o servidor
 * continua liberando, e alguem confia numa barreira que nao existe.
 *
 * Ver CONTRACT-DELTA-PERMISSOES.md.
 */
export function useUpdateUserPermissions() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ user, permissions }: { user: User; permissions: UserPermissions }) =>
      usersApi.update(user.id, { permissions }),
    onSuccess: (updated, { permissions }) => {
      const asked = (permissions.granted?.length ?? 0) + (permissions.revoked?.length ?? 0);
      const applied = overrideCount(updated);

      if (asked > 0 && updated.permissions === undefined) {
        toast.warning(
          `O servidor salvou o usuário, mas devolveu "${updated.name}" sem as permissões individuais. ` +
            "Enquanto o backend não aplicar o campo, este usuário continua com o acesso do cargo.",
          { duration: 8000 },
        );
      } else if (asked === 0) {
        toast.success(`"${updated.name}" voltou a seguir o padrão do cargo.`);
      } else {
        toast.success(
          `Permissões de "${updated.name}" atualizadas — ${applied} ajuste(s) em relação ao cargo.`,
        );
      }

      invalidate([queryKeys.users.all]);
    },
    onError: showError,
  });
}
