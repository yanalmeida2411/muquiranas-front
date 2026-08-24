export interface Settings {
  id: string;
  storeName: string;
  storePhone: string;
  storeAddress: string;
  storeDocument: string;
  /** Dias de antecedencia do alerta de validade. Default 30. */
  expiryAlertDays: number;
  lowStockAlertEnabled: boolean;
  /** "BRL" */
  currency: string;
  updatedAt: string;

  // --- Programa de fidelidade ---
  /** Desligado, nenhuma venda gera pontos e o modulo some da navegacao. */
  loyaltyEnabled: boolean;
  /** Valor gasto (R$) que corresponde a um bloco de pontos. Default 5. */
  loyaltyAmountPerPoint: number;
  /** Pontos gerados por bloco. Default 10 — ou seja, R$ 5 = 10 pontos. */
  loyaltyPointsPerUnit: number;
  /** Validade dos pontos em dias. 0 = nao expiram. Default 365. */
  loyaltyExpiryDays: number;

  // --- Janelas da inteligencia comercial ---
  /** Dias sem comprar a partir dos quais o cliente conta como inativo. */
  inactiveCustomerDays: number;
  /** Dias sem vender a partir dos quais o produto conta como parado. */
  staleProductDays: number;
  /** Taxa de servico sugerida no fechamento de comanda, em %. 0 = sem taxa. */
  defaultServiceFeePercent: number;
}

export type SettingsPayload = Partial<
  Pick<
    Settings,
    | "storeName"
    | "storePhone"
    | "storeAddress"
    | "storeDocument"
    | "expiryAlertDays"
    | "lowStockAlertEnabled"
    | "loyaltyEnabled"
    | "loyaltyAmountPerPoint"
    | "loyaltyPointsPerUnit"
    | "loyaltyExpiryDays"
    | "inactiveCustomerDays"
    | "staleProductDays"
    | "defaultServiceFeePercent"
  >
>;
