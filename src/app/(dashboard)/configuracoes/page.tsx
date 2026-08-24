"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock, Save } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryError } from "@/components/common/QueryError";
import { useSettings, useUpdateSettings } from "@/hooks/useSettings";
import { useAuth } from "@/hooks/useAuth";
import { roleLabel } from "@/lib/utils/labels";
import { formatDateTime } from "@/lib/utils/date";
import { API_URL } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

const settingsFormSchema = z.object({
  storeName: z
    .string()
    .trim()
    .min(2, "Informe o nome do estabelecimento")
    .max(80, "Nome muito longo"),
  storePhone: z.string().trim().max(20).optional().or(z.literal("")),
  storeAddress: z.string().trim().max(200).optional().or(z.literal("")),
  storeDocument: z.string().trim().max(20).optional().or(z.literal("")),
  expiryAlertDays: z
    .number({ invalid_type_error: "Informe os dias de alerta" })
    .int("Use um número inteiro de dias")
    .min(1, "Mínimo de 1 dia")
    .max(365, "Máximo de 365 dias"),
  lowStockAlertEnabled: z.boolean(),

  // Janelas da inteligencia comercial: definem o que conta como cliente
  // inativo e produto parado nas telas de analytics.
  inactiveCustomerDays: z
    .number({ invalid_type_error: "Informe os dias" })
    .int("Use um número inteiro de dias")
    .min(1, "Mínimo de 1 dia")
    .max(365, "Máximo de 365 dias"),
  staleProductDays: z
    .number({ invalid_type_error: "Informe os dias" })
    .int("Use um número inteiro de dias")
    .min(1, "Mínimo de 1 dia")
    .max(365, "Máximo de 365 dias"),
  defaultServiceFeePercent: z
    .number({ invalid_type_error: "Informe a taxa" })
    .min(0, "Não pode ser negativa")
    .max(100, "Não pode passar de 100%"),

  // Programa de pontos.
  loyaltyEnabled: z.boolean(),
  loyaltyAmountPerPoint: z
    .number({ invalid_type_error: "Informe o valor" })
    .gt(0, "Deve ser maior que zero")
    .max(10_000, "Valor acima do limite"),
  loyaltyPointsPerUnit: z
    .number({ invalid_type_error: "Informe os pontos" })
    .int("Pontos são inteiros")
    .gt(0, "Deve ser maior que zero")
    .max(100_000, "Valor acima do limite"),
  loyaltyExpiryDays: z
    .number({ invalid_type_error: "Informe os dias" })
    .int("Use um número inteiro de dias")
    .min(0, "Use 0 para pontos que não expiram")
    .max(3650, "Máximo de 3650 dias"),
});

type SettingsFormValues = z.infer<typeof settingsFormSchema>;

export default function ConfiguracoesPage() {
  const { data: settings, isLoading, isError, error, refetch } = useSettings();
  const updateSettings = useUpdateSettings();
  const { user, can } = useAuth();

  /**
   * Dados da empresa e regras de alerta sao do ADMIN.
   *
   * O vendedor VE (o nome da casa e a regua de validade explicam o que ele
   * encontra no estoque), mas nao altera: os campos ficam em somente-leitura e o
   * botao de salvar nem existe para ele. A barreira real e o
   * `PATCH /settings`, admin-only no backend — isto aqui e para o vendedor nao
   * digitar um dado que vai voltar 403 na cara dele.
   */
  const canManage = can("settings.manage");
  const readOnly = !canManage;

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: {
      storeName: "",
      storePhone: "",
      storeAddress: "",
      storeDocument: "",
      expiryAlertDays: 30,
      lowStockAlertEnabled: true,
      inactiveCustomerDays: 30,
      staleProductDays: 30,
      defaultServiceFeePercent: 0,
      loyaltyEnabled: false,
      loyaltyAmountPerPoint: 5,
      loyaltyPointsPerUnit: 10,
      loyaltyExpiryDays: 365,
    },
  });

  React.useEffect(() => {
    if (!settings) return;
    reset({
      storeName: settings.storeName,
      storePhone: settings.storePhone ?? "",
      storeAddress: settings.storeAddress ?? "",
      storeDocument: settings.storeDocument ?? "",
      expiryAlertDays: settings.expiryAlertDays,
      lowStockAlertEnabled: settings.lowStockAlertEnabled,
      inactiveCustomerDays: settings.inactiveCustomerDays,
      staleProductDays: settings.staleProductDays,
      defaultServiceFeePercent: settings.defaultServiceFeePercent,
      loyaltyEnabled: settings.loyaltyEnabled,
      loyaltyAmountPerPoint: settings.loyaltyAmountPerPoint,
      loyaltyPointsPerUnit: settings.loyaltyPointsPerUnit,
      loyaltyExpiryDays: settings.loyaltyExpiryDays,
    });
  }, [settings, reset]);

  async function onSubmit(values: SettingsFormValues) {
    // Cinto e suspensorio: sem o botao ninguem chega aqui pela interface, mas um
    // Enter dentro de um campo tambem submete formulario.
    if (!canManage) return;

    try {
      const saved = await updateSettings.mutateAsync(values);
      // Reseta o estado "sujo" do formulario a partir do que o servidor confirmou.
      reset({
        storeName: saved.storeName,
        storePhone: saved.storePhone ?? "",
        storeAddress: saved.storeAddress ?? "",
        storeDocument: saved.storeDocument ?? "",
        expiryAlertDays: saved.expiryAlertDays,
        lowStockAlertEnabled: saved.lowStockAlertEnabled,
        inactiveCustomerDays: saved.inactiveCustomerDays,
        staleProductDays: saved.staleProductDays,
        defaultServiceFeePercent: saved.defaultServiceFeePercent,
        loyaltyEnabled: saved.loyaltyEnabled,
        loyaltyAmountPerPoint: saved.loyaltyAmountPerPoint,
        loyaltyPointsPerUnit: saved.loyaltyPointsPerUnit,
        loyaltyExpiryDays: saved.loyaltyExpiryDays,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        for (const [field, message] of Object.entries(err.fieldErrors())) {
          setError(field as keyof SettingsFormValues, { type: "server", message });
        }
      }
    }
  }

  if (isError) {
    return <QueryError error={error} onRetry={() => void refetch()} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Configurações"
        description={
          canManage
            ? "Dados do estabelecimento e regras de alerta."
            : "Dados do estabelecimento e regras de alerta, em somente leitura."
        }
      />

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Estabelecimento</CardTitle>
              {readOnly ? (
                <span className="flex shrink-0 items-center gap-1.5 text-xs text-text-muted">
                  <Lock className="h-3.5 w-3.5" />
                  Somente leitura
                </span>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4">
              {readOnly ? (
                <p className="rounded border border-border bg-surface-hover px-3 py-2 text-xs text-text-secondary">
                  Os dados da empresa são alterados apenas pelo administrador. Se algum estiver
                  errado, peça a correção a ele.
                </p>
              ) : null}
              {isLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-[38px] rounded" />
                  ))}
                </div>
              ) : (
                <>
                  <Field
                    label="Nome"
                    htmlFor="storeName"
                    required
                    error={errors.storeName?.message}
                  >
                    <Input
                      id="storeName"
                      readOnly={readOnly}
                      invalid={Boolean(errors.storeName)}
                      {...register("storeName")}
                    />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Telefone" htmlFor="storePhone" error={errors.storePhone?.message}>
                      <Input
                        id="storePhone"
                        className="tabular"
                        readOnly={readOnly}
                        {...register("storePhone")}
                      />
                    </Field>

                    <Field
                      label="CNPJ / CPF"
                      htmlFor="storeDocument"
                      error={errors.storeDocument?.message}
                    >
                      <Input
                        id="storeDocument"
                        className="tabular font-mono"
                        readOnly={readOnly}
                        {...register("storeDocument")}
                      />
                    </Field>
                  </div>

                  <Field
                    label="Endereço"
                    htmlFor="storeAddress"
                    error={errors.storeAddress?.message}
                  >
                    <Input id="storeAddress" readOnly={readOnly} {...register("storeAddress")} />
                  </Field>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Alertas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field
                label="Dias de alerta de validade"
                htmlFor="expiryAlertDays"
                required
                error={errors.expiryAlertDays?.message}
                hint="Com quantos dias de antecedência avisar que um produto vai vencer."
              >
                <Input
                  id="expiryAlertDays"
                  type="number"
                  min={1}
                  max={365}
                  className="tabular w-32"
                  readOnly={readOnly}
                  invalid={Boolean(errors.expiryAlertDays)}
                  {...register("expiryAlertDays", { valueAsNumber: true })}
                />
              </Field>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                <div>
                  <Label htmlFor="lowStockAlertEnabled">Alerta de estoque baixo</Label>
                  <p className="mt-0.5 text-xs text-text-muted">
                    Destaca produtos que atingiram o estoque mínimo.
                  </p>
                </div>
                <Controller
                  control={control}
                  name="lowStockAlertEnabled"
                  render={({ field }) => (
                    <Switch
                      id="lowStockAlertEnabled"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={readOnly}
                    />
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* A tela de Fidelidade linka para "/configuracoes#fidelidade" ("Regras",
              "Ativar programa"). Os campos ja existiam no schema e viajavam no
              PATCH, mas nao tinham onde ser editados — o botao levava a lugar
              nenhum. O ancora #fidelidade e o destino daquele link. */}
          <Card id="fidelidade" className="scroll-mt-24">
            <CardHeader>
              <CardTitle>Programa de pontos</CardTitle>
              {readOnly ? (
                <span className="flex shrink-0 items-center gap-1.5 text-xs text-text-muted">
                  <Lock className="h-3.5 w-3.5" />
                  Somente leitura
                </span>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                <div>
                  <Label htmlFor="loyaltyEnabled">Clube de pontos ativo</Label>
                  <p className="mt-0.5 text-xs text-text-muted">
                    Desligado, nenhuma venda gera pontos — o saldo já acumulado é preservado.
                  </p>
                </div>
                <Controller
                  control={control}
                  name="loyaltyEnabled"
                  render={({ field }) => (
                    <Switch
                      id="loyaltyEnabled"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={readOnly}
                    />
                  )}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="A cada R$"
                  htmlFor="loyaltyAmountPerPoint"
                  required
                  error={errors.loyaltyAmountPerPoint?.message}
                  hint="Valor gasto que forma um bloco de pontos."
                >
                  <Input
                    id="loyaltyAmountPerPoint"
                    type="number"
                    step="0.01"
                    min={0.01}
                    className="tabular w-32"
                    readOnly={readOnly}
                    invalid={Boolean(errors.loyaltyAmountPerPoint)}
                    {...register("loyaltyAmountPerPoint", { valueAsNumber: true })}
                  />
                </Field>

                <Field
                  label="Rende quantos pontos"
                  htmlFor="loyaltyPointsPerUnit"
                  required
                  error={errors.loyaltyPointsPerUnit?.message}
                  hint="Ex.: R$ 5 = 10 pontos."
                >
                  <Input
                    id="loyaltyPointsPerUnit"
                    type="number"
                    min={1}
                    className="tabular w-32"
                    readOnly={readOnly}
                    invalid={Boolean(errors.loyaltyPointsPerUnit)}
                    {...register("loyaltyPointsPerUnit", { valueAsNumber: true })}
                  />
                </Field>
              </div>

              <Field
                label="Pontos expiram em (dias)"
                htmlFor="loyaltyExpiryDays"
                required
                error={errors.loyaltyExpiryDays?.message}
                hint="Use 0 para pontos que não expiram."
              >
                <Input
                  id="loyaltyExpiryDays"
                  type="number"
                  min={0}
                  max={3650}
                  className="tabular w-32"
                  readOnly={readOnly}
                  invalid={Boolean(errors.loyaltyExpiryDays)}
                  {...register("loyaltyExpiryDays", { valueAsNumber: true })}
                />
              </Field>
            </CardContent>
          </Card>

          {canManage ? (
            <div className="flex justify-end">
              <Button
                type="submit"
                variant="primary"
                loading={isSubmitting}
                disabled={!isDirty || isLoading}
              >
                {isSubmitting ? null : <Save />}
                Salvar configurações
              </Button>
            </div>
          ) : null}
        </form>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Sessão</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-text-muted">Usuário</dt>
                  <dd className="text-text-primary">{user?.name ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">E-mail</dt>
                  <dd className="break-all text-text-primary">{user?.email ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Perfil</dt>
                  <dd className="text-text-primary">{user ? roleLabel(user.role) : "—"}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sistema</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-text-muted">API</dt>
                  <dd className="break-all font-mono text-xs text-text-secondary">{API_URL}</dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Moeda</dt>
                  <dd className="text-text-primary">{settings?.currency ?? "BRL"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Última atualização</dt>
                  <dd className="tabular text-text-secondary">
                    {settings ? formatDateTime(settings.updatedAt) : "—"}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
