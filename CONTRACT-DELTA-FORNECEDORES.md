# CONTRACT DELTA — Fornecedores

Escrito pelo **frontend**. As telas de fornecedor já estão no ar (`/fornecedores`
e `/fornecedores/[id]`) e funcionam hoje **sem nenhum endpoint novo** — lendo o
que o sistema já tem. Este documento descreve o que falta no backend para o
módulo ficar completo, e o que o front espera receber quando ele chegar.

Enquanto `/api/v1/suppliers` responder 404, a tela entra em **modo derivado** e
avisa o operador. Mesmo caminho que `/tabs` seguiu em `CONTRACT-DELTA-COMANDAS.md`.

---

## 1. O que a tela já faz sem backend novo

Os agregados de compra são calculados a partir de **dados reais que já existem**:

| Informação | De onde sai hoje |
|---|---|
| Quem são os fornecedores | `product.supplierName` (campo já existente) |
| O que se compra de cada um | produtos agrupados por `supplierName` |
| Histórico de compras | `GET /inventory/movements?type=ENTRY` |
| Data e valor da última compra | a entrada mais recente do fornecedor |
| Total comprado / valor médio | soma das entradas × custo do produto |
| Quantidade de pedidos | entradas agrupadas por **dia** (fuso do bar) |
| Produtos mais comprados | soma por produto dentro dessas entradas |

Implementação em `src/lib/suppliers/derive.ts` (funções puras, com testes em
`derive.test.ts`).

### Duas aproximações que o backend pode eliminar

1. **Valor da entrada = quantidade × custo atual do produto.**
   `StockMovement` não guarda o custo praticado na compra. É a maior imprecisão
   do modo derivado: se o custo do produto for atualizado, o histórico inteiro
   se reescreve. **Pedido:** gravar `unitCost` no movimento de entrada.
2. **Um pedido = as entradas do mesmo fornecedor no mesmo dia.**
   Um recebimento com 6 produtos vira 6 lançamentos; contá-los como 6 pedidos
   multiplicaria o número de compras. **Pedido:** um identificador de
   recebimento, ou o próprio `supplierId` no movimento.

---

## 2. Cadastro — `/api/v1/suppliers`

Admin-only (o front esconde o menu para `SELLER`, mas quem barra é o backend).

```ts
interface SupplierResponse {
  id: string;
  name: string;          // razão social / nome principal — obrigatório
  tradeName: string;     // nome fantasia; "" quando não informado
  document: string;      // CNPJ ou CPF, SÓ DÍGITOS (o front manda sem máscara)
  phone: string;         // só dígitos
  whatsapp: string;      // só dígitos
  email: string;
  address: string;
  notes: string;
  isActive: boolean;
  createdAt: string;     // RFC3339 UTC
  updatedAt: string;

  // Agregados de compra — mesma ideia de totalSpent/salesCount em Customer:
  // calculados por JOIN, presentes na LISTAGEM e no detalhe, nunca N+1.
  totalPurchased: number;
  purchaseCount: number;
  averagePurchase: number;
  lastPurchaseAt: string | null;
  lastPurchaseAmount: number;
  firstPurchaseAt: string | null;
  productCount: number;
}
```

### Rotas

| Rota | Retorno |
|---|---|
| `GET /suppliers` `?page&limit&search&status=active\|inactive` | `Supplier[]` + meta |
| `GET /suppliers/:id` | `Supplier` |
| `POST /suppliers` | `Supplier` |
| `PATCH /suppliers/:id` | `Supplier` (inclui `isActive` — a inativação usa esta rota, não uma própria) |
| `GET /suppliers/:id/stats` | `SupplierStats` |
| `GET /suppliers/:id/purchases` `?page&limit` | `SupplierPurchase[]` + meta |

`search` casa nome, nome fantasia, documento, telefone e e-mail — como
`GET /customers` já faz.

```ts
interface SupplierStats extends /* os agregados acima */ {
  supplierId: string;
  name: string;
  topProducts: Array<{
    productId: string; productName: string; sku: string;
    quantity: number; total: number; lastPurchaseAt: string | null;
  }>;
}

interface SupplierPurchase {
  id: string;
  date: string;          // RFC3339
  items: Array<{
    productId: string; productName: string; sku: string;
    quantity: number; unitCost: number; total: number;
  }>;
  itemCount: number;     // soma das quantidades
  total: number;
  userName: string;      // quem lançou a entrada
  reason: string;
}
```

### Validações esperadas

- `name` obrigatório, 2–120, normalizado por `utils.NormalizeName` (item 6 do
  `CONTRACT-DELTA-AJUSTES`).
- `document` opcional; se vier, valida CPF **ou** CNPJ pelos dígitos
  verificadores e recusa duplicado (`409 DUPLICATE_DOCUMENT`).
- `email` opcional, formato válido.
- Fornecedor **não se apaga**: `isActive: false` é a saída. O histórico depende
  dele.

### Vínculo com produto

O front continua enviando `supplierName` no cadastro de produto — não mudei o
contrato de produto. Quando `/suppliers` existir, o caminho natural é
`ProductResponse.supplierId` (com `supplierName` mantido para compatibilidade).
**Avise antes de trocar**, que aí o `ProductForm` vira um seletor.

---

## 3. Erros

Enquanto as rotas não existirem, **404 é o esperado** e a tela trata como
"módulo pendente". Depois de publicadas, os códigos usuais:
`VALIDATION_ERROR`, `NOT_FOUND`, `DUPLICATE_DOCUMENT`, `FORBIDDEN` (não-admin).

---

## 4. Onde isso vive no front

```
src/types/supplier.ts              # espelho deste documento
src/lib/api/suppliers.ts           # cliente das rotas acima
src/lib/suppliers/derive.ts        # modo derivado (+ derive.test.ts)
src/hooks/useSuppliers.ts          # escolhe registry x derivado
src/components/suppliers/          # formulário e aviso de modo derivado
src/app/(dashboard)/fornecedores/  # listagem e detalhe
```

Publicado o backend, nada precisa ser reescrito: `useSupplierDirectory` deixa de
cair no modo derivado sozinho.
