/**
 * FORNECEDORES.
 *
 * Duas metades com origens diferentes:
 *
 * 1. **Cadastro** (nome, documento, contatos, status) — precisa de persistencia,
 *    entao vive em `/suppliers`. O contrato esta em
 *    `CONTRACT-DELTA-FORNECEDORES.md`, na raiz deste repositorio.
 * 2. **Historico de compras** (quanto, quando, o que) — NAO e cadastro novo: sao
 *    as entradas de estoque que ja existem hoje (`GET /inventory/movements`
 *    com `type=ENTRY`) cruzadas com o `supplierName` do produto. Enquanto o
 *    backend nao devolver os agregados prontos, o front deriva a partir desses
 *    dados reais — nunca de dado inventado. Ver `lib/suppliers/derive.ts`.
 *
 * Os campos de agregado abaixo sao os mesmos nos dois caminhos, entao a tela nao
 * sabe (nem precisa saber) de onde vieram.
 */
import type { PaginationParams } from "./api";

export interface SupplierTotals {
  /** Soma de todas as entradas atribuidas a este fornecedor. */
  totalPurchased: number;
  /** Quantos recebimentos distintos — nao quantos itens. */
  purchaseCount: number;
  averagePurchase: number;
  lastPurchaseAt: string | null;
  lastPurchaseAmount: number;
  firstPurchaseAt: string | null;
  /** Produtos distintos ja comprados deste fornecedor. */
  productCount: number;
}

export interface Supplier extends SupplierTotals {
  id: string;
  /** Razao social, ou o nome pelo qual o bar conhece o fornecedor. */
  name: string;
  /** Nome fantasia. Vazio quando nao se aplica. */
  tradeName: string;
  /** CNPJ ou CPF, so digitos. */
  document: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  notes: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierPayload {
  name: string;
  tradeName?: string;
  document?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  notes?: string;
  isActive?: boolean;
}

export interface SupplierTopProduct {
  productId: string;
  productName: string;
  sku: string;
  /** Quantidade total comprada no periodo coberto pelo historico. */
  quantity: number;
  total: number;
  lastPurchaseAt: string | null;
}

export interface SupplierPurchaseItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  /** Custo unitario usado no calculo. */
  unitCost: number;
  total: number;
}

/** Um recebimento: as entradas de estoque de um fornecedor num mesmo dia. */
export interface SupplierPurchase {
  id: string;
  date: string;
  items: SupplierPurchaseItem[];
  /** Soma das quantidades dos itens. */
  itemCount: number;
  total: number;
  /** Quem lancou a entrada. */
  userName: string;
  reason: string;
}

export interface SupplierStats extends SupplierTotals {
  supplierId: string;
  name: string;
  topProducts: SupplierTopProduct[];
}

export interface SupplierListParams extends PaginationParams {
  /** Busca por nome, fantasia, documento, telefone ou e-mail. */
  search?: string;
  status?: "active" | "inactive";
}
