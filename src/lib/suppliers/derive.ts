/**
 * Fornecedores a partir dos dados que o sistema JA tem.
 *
 * O bar nao possui (ainda) um modulo de compras. Mas possui duas coisas que,
 * juntas, respondem quase todas as perguntas sobre fornecedor:
 *
 * - `product.supplierName` — de quem vem cada produto;
 * - as movimentacoes de estoque do tipo `ENTRY` — o que entrou, quanto e quando.
 *
 * Este arquivo cruza as duas e produz o historico de compras. Nada aqui e
 * inventado ou mockado: se um fornecedor nunca recebeu entrada de estoque, ele
 * aparece com o historico vazio, e nao com numeros de enfeite.
 *
 * DUAS APROXIMACOES ASSUMIDAS, e por que sao aceitaveis:
 *
 * 1. **Valor da entrada = quantidade x custo ATUAL do produto.** O movimento de
 *    estoque nao guarda o custo praticado na compra. Enquanto o backend nao
 *    gravar isso (esta no contrato), o custo cadastrado e a melhor estimativa
 *    disponivel — e e a mesma base que a tela de estoque usa para dizer quanto
 *    vale o estoque parado.
 * 2. **Um "pedido" = as entradas do mesmo fornecedor no mesmo dia.** Um
 *    recebimento de distribuidora chega com varios produtos e vira varios
 *    lancamentos; conta-los como pedidos separados multiplicaria o numero de
 *    compras por cinco. O dia e no fuso do bar, nao em UTC.
 *
 * As funcoes sao puras de proposito: e o unico jeito de testar a aritmetica sem
 * subir React nem servidor.
 */
import { dayKey } from "@/lib/utils/date";
import { foldText } from "@/lib/utils/text";
import { roundMoney } from "@/lib/utils/currency";
import type { StockMovement } from "@/types/inventory";
import type { Product } from "@/types/product";
import type {
  Supplier,
  SupplierPurchase,
  SupplierPurchaseItem,
  SupplierTopProduct,
} from "@/types/supplier";

/** Fornecedor montado a partir do estoque, com o historico junto. */
export interface DerivedSupplier extends Supplier {
  purchases: SupplierPurchase[];
  topProducts: SupplierTopProduct[];
}

/** "Distribuidora São Jorge Ltda" -> "distribuidora-sao-jorge-ltda" */
export function supplierSlug(name: string): string {
  return foldText(name)
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** CHAVE de comparacao de nome: ignora acento, caixa e espaco duplicado. */
export function supplierKey(name: string): string {
  return supplierSlug(name);
}

const EMPTY_TOTALS = {
  totalPurchased: 0,
  purchaseCount: 0,
  averagePurchase: 0,
  lastPurchaseAt: null as string | null,
  lastPurchaseAmount: 0,
  firstPurchaseAt: null as string | null,
  productCount: 0,
};

interface Bucket {
  name: string;
  products: Product[];
  movements: StockMovement[];
}

/**
 * Agrupa as entradas de estoque em recebimentos (um por fornecedor/dia).
 * Exportada porque a tela de detalhe reaproveita quando o backend ainda nao
 * expoe `/suppliers/:id/purchases`.
 */
export function buildPurchases(
  movements: StockMovement[],
  productById: Map<string, Product>,
): SupplierPurchase[] {
  const groups = new Map<string, SupplierPurchase>();

  for (const movement of movements) {
    const product = productById.get(movement.productId);
    const unitCost = product?.costPrice ?? 0;
    const total = roundMoney(movement.quantity * unitCost);

    const item: SupplierPurchaseItem = {
      productId: movement.productId,
      productName: product?.name ?? movement.product?.name ?? "Produto removido",
      sku: product?.sku ?? movement.product?.sku ?? "",
      quantity: movement.quantity,
      unitCost,
      total,
    };

    const key = dayKey(movement.createdAt);
    const existing = groups.get(key);

    if (!existing) {
      groups.set(key, {
        id: key,
        date: movement.createdAt,
        items: [item],
        itemCount: movement.quantity,
        total,
        userName: movement.userName || "—",
        reason: movement.reason || "",
      });
      continue;
    }

    existing.items.push(item);
    existing.itemCount += movement.quantity;
    existing.total = roundMoney(existing.total + total);
    // O grupo carrega a data do lancamento mais recente do dia.
    if (movement.createdAt > existing.date) existing.date = movement.createdAt;
    if (!existing.reason && movement.reason) existing.reason = movement.reason;
  }

  return Array.from(groups.values()).sort((a, b) => b.date.localeCompare(a.date));
}

function buildTopProducts(purchases: SupplierPurchase[]): SupplierTopProduct[] {
  const byProduct = new Map<string, SupplierTopProduct>();

  for (const purchase of purchases) {
    for (const item of purchase.items) {
      const current = byProduct.get(item.productId);
      if (!current) {
        byProduct.set(item.productId, {
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          quantity: item.quantity,
          total: item.total,
          lastPurchaseAt: purchase.date,
        });
        continue;
      }
      current.quantity += item.quantity;
      current.total = roundMoney(current.total + item.total);
      if (purchase.date > (current.lastPurchaseAt ?? "")) current.lastPurchaseAt = purchase.date;
    }
  }

  return Array.from(byProduct.values()).sort((a, b) => b.total - a.total);
}

/**
 * Monta a lista de fornecedores a partir do catalogo e das entradas de estoque.
 *
 * O catalogo e quem define QUEM existe: um fornecedor com produto cadastrado e
 * nenhuma entrada ainda aparece, zerado. Entradas de produto sem fornecedor
 * informado sao ignoradas — atribui-las a alguem seria chute.
 */
export function deriveSuppliers(products: Product[], entries: StockMovement[]): DerivedSupplier[] {
  const productById = new Map(products.map((product) => [product.id, product]));
  const buckets = new Map<string, Bucket>();

  const bucketFor = (name: string): Bucket | null => {
    const clean = name.trim();
    if (!clean) return null;
    const key = supplierKey(clean);
    if (!key) return null;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { name: clean, products: [], movements: [] };
      buckets.set(key, bucket);
    }
    return bucket;
  };

  for (const product of products) {
    bucketFor(product.supplierName ?? "")?.products.push(product);
  }

  for (const movement of entries) {
    if (movement.type !== "ENTRY") continue;
    const product = productById.get(movement.productId);
    if (!product) continue;
    bucketFor(product.supplierName ?? "")?.movements.push(movement);
  }

  const now = new Date().toISOString();

  return Array.from(buckets.entries())
    .map(([key, bucket]) => {
      const purchases = buildPurchases(bucket.movements, productById);
      const topProducts = buildTopProducts(purchases);
      const totalPurchased = roundMoney(
        purchases.reduce((sum, purchase) => sum + purchase.total, 0),
      );
      const purchaseCount = purchases.length;
      const last = purchases[0] ?? null;
      const first = purchases[purchases.length - 1] ?? null;

      const supplier: DerivedSupplier = {
        ...EMPTY_TOTALS,
        id: key,
        name: bucket.name,
        tradeName: "",
        document: "",
        phone: "",
        whatsapp: "",
        email: "",
        address: "",
        notes: "",
        // Sem cadastro proprio, "ativo" e a leitura possivel: alguem ainda
        // vende algo que compramos dele.
        isActive: bucket.products.some((product) => product.isActive),
        createdAt: first?.date ?? now,
        updatedAt: last?.date ?? now,
        totalPurchased,
        purchaseCount,
        averagePurchase: purchaseCount > 0 ? roundMoney(totalPurchased / purchaseCount) : 0,
        lastPurchaseAt: last?.date ?? null,
        lastPurchaseAmount: last?.total ?? 0,
        firstPurchaseAt: first?.date ?? null,
        productCount: bucket.products.length,
        purchases,
        topProducts,
      };

      return supplier;
    })
    .sort((a, b) => {
      // Quem comprou mais aparece primeiro; empate (dois zerados) volta ao nome.
      if (b.totalPurchased !== a.totalPurchased) return b.totalPurchased - a.totalPurchased;
      return a.name.localeCompare(b.name, "pt-BR");
    });
}

/** Busca por nome — o unico campo que o modo derivado tem para buscar. */
export function searchSuppliers<T extends { name: string }>(list: T[], term: string): T[] {
  const query = supplierKey(term);
  if (!query) return list;
  return list.filter((supplier) => supplierKey(supplier.name).includes(query));
}

/** Recorte de pagina, para a listagem derivada usar a mesma Pagination. */
export function paginate<T>(list: T[], page: number, limit: number) {
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const current = Math.min(Math.max(1, page), totalPages);
  return {
    data: list.slice((current - 1) * limit, current * limit),
    meta: { page: current, limit, total, totalPages },
  };
}
