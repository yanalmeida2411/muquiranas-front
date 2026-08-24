import { z } from "zod";
import { ALL_ROLES } from "@/lib/permissions";
import type { Role } from "@/types/common";

/**
 * Os cargos validos saem de `ALL_ROLES`, e nao de uma lista repetida aqui.
 *
 * A lista duplicada foi o que deixou o formulario recusando cargo novo depois
 * que ele entrou no sistema — o mesmo erro que ja tinha acontecido com as
 * unidades de produto. Uma fonte so.
 */
const roleEnum = z.enum(ALL_ROLES as unknown as [Role, ...Role[]]);

/**
 * Formulario de usuario — serve para criar e para editar.
 *
 * A senha e opcional porque na edicao o campo em branco significa "manter a
 * senha atual". A obrigatoriedade na criacao e imposta pelo `superRefine`
 * abaixo, que sabe em qual dos dois modos o formulario esta.
 */
export const userSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nome deve ter ao menos 2 caracteres")
      .max(150, "Máximo de 150 caracteres"),
    email: z
      .string()
      .trim()
      .min(1, "E-mail é obrigatório")
      .email("E-mail inválido")
      .max(150, "Máximo de 150 caracteres"),
    password: z
      .string()
      .max(100, "Máximo de 100 caracteres")
      .refine((value) => value === "" || value.length >= 6, "Senha deve ter ao menos 6 caracteres"),
    role: roleEnum,
    isActive: z.boolean(),
    /** Controlado pela tela, nunca editavel: diz se estamos criando. */
    isCreating: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (values.isCreating && values.password.length < 6) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["password"],
        message: "Defina uma senha de ao menos 6 caracteres",
      });
    }
  });

export type UserFormValues = z.infer<typeof userSchema>;
