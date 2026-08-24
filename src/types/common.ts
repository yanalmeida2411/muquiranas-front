/**
 * Enums do backend — valores literais exatos de Muquiranas/CONTRACT-API.md secao 2.
 * NAO inventar valor aqui: se faltar algo, pedir ao backend e atualizar o contrato.
 */

export type DiscountType = "FIXED" | "PERCENT";

export type PaymentMethod = "CASH" | "CREDIT_CARD" | "DEBIT_CARD" | "PIX" | "TRANSFER" | "OTHER";

/** DOSE e GARRAFA entraram a pedido do front: e um bar, sao as duas unidades
 *  mais vendidas do balcao e antes viravam UN. */
export type ProductUnit = "UN" | "KG" | "L" | "CX" | "PC" | "ML" | "G" | "DOSE" | "GARRAFA";

/**
 * Cargos do sistema.
 *
 * CASHIER substitui o antigo operador de balcao: ele carrega exatamente o
 * conjunto de permissoes que `SELLER` tinha, para que os usuarios ja
 * cadastrados possam ser migrados sem perder acesso. `SELLER` continua
 * existindo, agora como o vendedor de salao — que atende e lanca comanda, mas
 * nao opera a gaveta. Ver CONTRACT-DELTA-CARGOS.md.
 */
export type Role = "ADMIN" | "MANAGER" | "FINANCE" | "CASHIER" | "SELLER";

/** Query param — minusculo de proposito, conforme o contrato. */
export type ProductStatus = "active" | "inactive";

export interface EntityRef {
  id: string;
  name: string;
}

/**
 * Situacao de estoque.
 * O backend expoe apenas `isLowStock`; o front deriva os tres estados
 * para poder pintar badge e filtro. Ver `stockStatusOf`.
 */
export type StockStatus = "OK" | "LOW" | "OUT";
