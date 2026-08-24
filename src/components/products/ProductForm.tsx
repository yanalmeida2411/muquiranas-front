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
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { MoneyInput } from "@/components/common/MoneyInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCategoryOptions } from "@/hooks/useCategories";
import { useSupplierOptions } from "@/hooks/useSuppliers";
import { useCreateProduct, useUpdateProduct } from "@/hooks/useProducts";
import { productSchema, type ProductFormValues } from "@/lib/validations/product.schema";
import { PRODUCT_UNITS, UNIT_LABELS } from "@/lib/utils/labels";
import { formatPercent } from "@/lib/utils/currency";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import type { Product, ProductPayload } from "@/types/product";

/**
 * Valor sentinela do seletor de fornecedor.
 *
 * O Radix Select nao aceita `SelectItem` com `value=""` — string vazia e
 * como ele representa "nada selecionado" internamente. "Sem fornecedor" e uma
 * escolha explicita do operador, entao precisa de um valor proprio, traduzido
 * de volta para "" na hora de montar o payload.
 */
const NO_SUPPLIER = "__sem_fornecedor__";

/** Uma opcao do seletor. `note` marca o vinculo herdado que nao vale mais. */
interface SupplierOption {
  name: string;
  note?: string;
}

interface ProductFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Ausente = criacao. */
  product?: Product | null;
}

const EMPTY: ProductFormValues = {
  name: "",
  sku: "",
  barcode: "",
  description: "",
  categoryId: null,
  costPrice: 0,
  salePrice: 0,
  stockQuantity: 0,
  minStock: 0,
  unit: "UN",
  tracksExpiry: false,
  expiryDate: "",
  supplierName: "",
  isActive: true,
};

function toFormValues(product: Product): ProductFormValues {
  return {
    name: product.name,
    sku: product.sku,
    barcode: product.barcode ?? "",
    description: product.description ?? "",
    categoryId: product.categoryId,
    costPrice: product.costPrice,
    salePrice: product.salePrice,
    stockQuantity: product.stockQuantity,
    minStock: product.minStock,
    unit: product.unit,
    tracksExpiry: product.tracksExpiry,
    expiryDate: product.expiryDate ?? "",
    supplierName: product.supplierName ?? "",
    isActive: product.isActive,
  };
}

export function ProductForm({ open, onOpenChange, product }: ProductFormProps) {
  const isEdit = Boolean(product);
  const { data: categories } = useCategoryOptions();
  const suppliers = useSupplierOptions();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: EMPTY,
  });

  React.useEffect(() => {
    if (!open) return;
    reset(product ? toFormValues(product) : EMPTY);
  }, [open, product, reset]);

  const currentSupplier = watch("supplierName");

  /*
   * A lista e fechada: so fornecedor que existe de fato.
   *
   * A unica entrada que nao vem do cadastro e o valor JA GRAVADO neste produto,
   * quando ele aponta para alguem inativo ou que nao esta mais la. Ela entra
   * marcada e serve para uma coisa so: nao destruir o vinculo existente porque
   * o administrador abriu a tela para corrigir o preco. Trocar para outro
   * fornecedor ou para "sem fornecedor" continua sendo possivel; voltar para o
   * nome invalido depois de sair dele, nao.
   */
  const supplierOptions = React.useMemo<SupplierOption[]>(() => {
    const current = (currentSupplier ?? "").trim();
    const options: SupplierOption[] = suppliers.names.map((name) => ({ name }));
    if (!current || suppliers.names.includes(current)) return options;

    const note = suppliers.inactiveNames.includes(current) ? "inativo" : "não cadastrado";
    return [...options, { name: current, note }].sort((a, b) =>
      a.name.localeCompare(b.name, "pt-BR"),
    );
  }, [suppliers.names, suppliers.inactiveNames, currentSupplier]);

  const costPrice = watch("costPrice");
  const salePrice = watch("salePrice");
  const tracksExpiry = watch("tracksExpiry");

  // Preview da margem enquanto digita — a fonte oficial continua sendo a API.
  const margin = salePrice > 0 ? ((salePrice - costPrice) / salePrice) * 100 : 0;

  async function onSubmit(values: ProductFormValues) {
    const payload: ProductPayload = {
      name: values.name,
      sku: values.sku,
      barcode: values.barcode || null,
      description: values.description || "",
      categoryId: values.categoryId || null,
      costPrice: values.costPrice,
      salePrice: values.salePrice,
      stockQuantity: values.stockQuantity,
      minStock: values.minStock,
      unit: values.unit,
      tracksExpiry: values.tracksExpiry,
      expiryDate: values.tracksExpiry ? values.expiryDate || null : null,
      supplierName: values.supplierName || "",
      isActive: values.isActive ?? true,
    };

    try {
      if (product) {
        // O estoque so muda por /inventory/adjust — o backend ignora aqui de qualquer forma.
        const { stockQuantity: _ignored, ...rest } = payload;
        await updateProduct.mutateAsync({ id: product.id, payload: rest });
      } else {
        await createProduct.mutateAsync(payload);
      }
      onOpenChange(false);
    } catch (error) {
      // Erro de validacao do backend vira erro de campo no formulario.
      if (error instanceof ApiError) {
        for (const [field, message] of Object.entries(error.fieldErrors())) {
          if (field in EMPTY) {
            setError(field as keyof ProductFormValues, { type: "server", message });
          }
        }
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar produto" : "Novo produto"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "O estoque não é alterado aqui — use a tela de Estoque para movimentar."
              : "Cadastre o item que será vendido no PDV."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <Field label="Nome" htmlFor="name" required error={errors.name?.message}>
              <Input id="name" autoFocus invalid={Boolean(errors.name)} {...register("name")} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="SKU" htmlFor="sku" required error={errors.sku?.message}>
                <Input
                  id="sku"
                  className="font-mono"
                  placeholder="BEB-001"
                  invalid={Boolean(errors.sku)}
                  {...register("sku")}
                />
              </Field>

              <Field
                label="Código de barras"
                htmlFor="barcode"
                error={errors.barcode?.message}
                hint="Opcional — usado pelo leitor no PDV"
              >
                <Input
                  id="barcode"
                  className="font-mono"
                  inputMode="numeric"
                  invalid={Boolean(errors.barcode)}
                  {...register("barcode")}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Categoria" error={errors.categoryId?.message}>
                <Controller
                  control={control}
                  name="categoryId"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? "none"}
                      onValueChange={(value) => field.onChange(value === "none" ? null : value)}
                    >
                      <SelectTrigger invalid={Boolean(errors.categoryId)}>
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sem categoria</SelectItem>
                        {(categories ?? []).map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>

              <Field label="Unidade" error={errors.unit?.message}>
                <Controller
                  control={control}
                  name="unit"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PRODUCT_UNITS.map((unit) => (
                          <SelectItem key={unit} value={unit}>
                            {UNIT_LABELS[unit]} ({unit})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Preço de custo" error={errors.costPrice?.message}>
                <Controller
                  control={control}
                  name="costPrice"
                  render={({ field }) => (
                    <MoneyInput
                      value={field.value}
                      onChange={field.onChange}
                      invalid={Boolean(errors.costPrice)}
                    />
                  )}
                />
              </Field>

              <Field label="Preço de venda" required error={errors.salePrice?.message}>
                <Controller
                  control={control}
                  name="salePrice"
                  render={({ field }) => (
                    <MoneyInput
                      value={field.value}
                      onChange={field.onChange}
                      invalid={Boolean(errors.salePrice)}
                    />
                  )}
                />
              </Field>

              <div className="flex flex-col gap-1.5">
                <Label>Margem</Label>
                <div
                  className={cn(
                    "flex h-[38px] items-center rounded border border-border bg-surface-hover px-3 text-sm",
                    margin < 0
                      ? "text-danger"
                      : margin >= 30
                        ? "text-success"
                        : "text-text-primary",
                  )}
                >
                  <span className="tabular font-medium">
                    {salePrice > 0 ? formatPercent(margin) : "—"}
                  </span>
                </div>
                <p className="text-xs text-text-muted">Calculada automaticamente</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Estoque inicial"
                htmlFor="stockQuantity"
                error={errors.stockQuantity?.message}
                hint={isEdit ? "Alterado apenas pela tela de Estoque" : undefined}
              >
                <Input
                  id="stockQuantity"
                  type="number"
                  min={0}
                  step="any"
                  className="tabular"
                  disabled={isEdit}
                  invalid={Boolean(errors.stockQuantity)}
                  {...register("stockQuantity", { valueAsNumber: true })}
                />
              </Field>

              <Field
                label="Estoque mínimo"
                htmlFor="minStock"
                error={errors.minStock?.message}
                hint="Dispara o alerta de reposição"
              >
                <Input
                  id="minStock"
                  type="number"
                  min={0}
                  step="any"
                  className="tabular"
                  invalid={Boolean(errors.minStock)}
                  {...register("minStock", { valueAsNumber: true })}
                />
              </Field>
            </div>

            <div className="rounded-lg border border-border p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <Label htmlFor="tracksExpiry">Controla validade</Label>
                  <p className="mt-0.5 text-xs text-text-muted">
                    Produto vencido é bloqueado automaticamente no PDV.
                  </p>
                </div>
                <Controller
                  control={control}
                  name="tracksExpiry"
                  render={({ field }) => (
                    <Switch
                      id="tracksExpiry"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  )}
                />
              </div>

              {tracksExpiry ? (
                <div className="mt-3">
                  <Field
                    label="Data de validade"
                    htmlFor="expiryDate"
                    required
                    error={errors.expiryDate?.message}
                  >
                    <Input
                      id="expiryDate"
                      type="date"
                      invalid={Boolean(errors.expiryDate)}
                      {...register("expiryDate")}
                    />
                  </Field>
                </div>
              ) : null}
            </div>

            <Field
              label="Fornecedor"
              error={errors.supplierName?.message}
              hint={
                suppliers.names.length === 0 && !suppliers.isLoading
                  ? "Nenhum fornecedor ativo. Cadastre em Fornecedores para poder vincular."
                  : "Trocar ou remover não apaga as compras já registradas."
              }
            >
              <Controller
                control={control}
                name="supplierName"
                render={({ field }) => (
                  <Select
                    value={field.value ? field.value : NO_SUPPLIER}
                    onValueChange={(value) => field.onChange(value === NO_SUPPLIER ? "" : value)}
                  >
                    <SelectTrigger invalid={Boolean(errors.supplierName)}>
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_SUPPLIER}>Sem fornecedor</SelectItem>
                      {supplierOptions.map((option) => (
                        <SelectItem key={option.name} value={option.name}>
                          {option.name}
                          {option.note ? (
                            <span className="text-text-muted"> ({option.note})</span>
                          ) : null}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>

            <Field label="Descrição" htmlFor="description" error={errors.description?.message}>
              <Textarea id="description" {...register("description")} />
            </Field>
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
              {isEdit ? "Salvar alterações" : "Cadastrar produto"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
