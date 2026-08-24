# CONTRACT DELTA — Caixa por forma de pagamento

Escrito pelo **frontend**. As telas de caixa já estão no ar com a separação por
forma de pagamento (`/caixa`, `/caixa/[id]`) e **não quebram sem endpoint novo**:
o que o backend ainda não separa aparece como `—`, com um aviso explícito na
tela, em vez de virar `R$ 0,00`. Este documento descreve o que falta no backend
e o formato exato que o front já sabe ler.

Mesmo padrão de `CONTRACT-DELTA-FORNECEDORES.md`.

---

## 1. A regra que o front assume

**Dinheiro físico ≠ Pix ≠ Crédito ≠ Débito.**

- Só `CASH` passa pela gaveta e entra em `expectedAmount`.
- Pix, crédito e débito **nunca** aumentam o valor esperado em espécie.
- O `expectedAmount` atual já respeita isso e **não deve mudar**.

O front nunca soma venda para produzir esses totais: quem calcula é o backend.
A única coisa que o front faz é escolher, entre os formatos abaixo, qual chegou
(`src/lib/cash/breakdown.ts`, com testes em `breakdown.test.ts`).

---

## 2. `CashRegisterTotals` — campos novos

O front aceita **duas formas** do mesmo dado. A do mapa é a preferida.

### Preferida — mapa por forma de pagamento

```ts
interface CashRegisterTotals {
  // ...campos atuais, inalterados
  salesByMethod: {            // R$ por forma, só vendas COMPLETED
    CASH: number;
    PIX: number;
    CREDIT_CARD: number;
    DEBIT_CARD: number;
    TRANSFER: number;
    OTHER: number;
  };
  salesCountByMethod?: {      // quantidade de vendas por forma (opcional)
    [K in PaymentMethod]?: number;
  };
  totalSales: number;         // soma de TODAS as formas
}
```

### Alternativa — campos avulsos

```ts
pixSales: number;
creditSales: number;
debitSales: number;
transferSales?: number;
totalSales: number;
```

### Regras

| Campo | Regra |
|---|---|
| `cashSales` | continua existindo e continua sendo o único que entra em `expectedAmount` |
| `cardSales` | manter por compatibilidade = `creditSales + debitSales` |
| `otherSales` | **muda de significado**: com a separação publicada, passa a ser só `OTHER`. Hoje é um balde misto (Pix + transferência + outros) |
| `totalSales` | enviar sempre. Sem ele o front recalcula, e a soma dele é a que aparece como "Total geral" |
| Venda cancelada | não entra em nenhum total |

Enquanto `pixSales`/`salesByMethod` não existirem, o front mostra `—` nas três
formas eletrônicas, exibe o agregado `cardSales` que ainda dá para afirmar, e
avisa na tela que o servidor não separa. A conferência do dinheiro segue intacta.

**Onde precisa vir:** em toda resposta que já traz `totals` — `GET
/cash-registers` (listagem), `/cash-registers/current`, `/cash-registers/:id`,
`/cash-registers/summary` e a resposta do `POST /cash-registers/:id/close`.

---

## 3. Fechamento

`POST /cash-registers/:id/close` não muda de payload. A resposta deve congelar
os totais por forma junto com `expectedAmount`/`countedAmount`/`difference`,
para o histórico continuar mostrando os mesmos números meses depois.

A conferência física (`countedAmount`) continua valendo **só para dinheiro**.
Não existe conferência de Pix/cartão: eles são apresentados como valores
eletrônicos registrados nas vendas.

---

## 4. Histórico administrativo

`GET /cash-registers` já atende — o front usa os filtros existentes:

- `status=OPEN|CLOSED|CANCELLED`
- `userId=<id>` (responsável)
- `startDate` / `endDate`
- `page` / `limit`

**Pedido:** que `totals` venha preenchido também nesta listagem (hoje o front
já lê o que vier), inclusive para os caixas com `status=OPEN` — é o que responde
"quais caixas estão abertos agora e quanto cada um já movimentou".

Nenhum endpoint novo é necessário aqui. **Não criar** `/cash-registers/history`.

---

## 5. Detalhamento — vendas do turno

A tela `/caixa/[id]` lista as vendas do turno. Hoje ela chama:

```
GET /sales?cashRegisterId=<id>&startDate=…&endDate=…&limit=200
```

`cashRegisterId` **ainda não é filtro suportado**. Até ser, o front refiltra por
`sale.cashRegisterId` no cliente — então a tela mostra os dados certos, só
carrega mais do que precisa. O pedido é aceitar esse parâmetro em `GET /sales`.

Alternativa igualmente aceita: `GET /cash-registers/:id/sales` paginado, com o
mesmo shape de `Sale`. Se este endpoint aparecer, o front migra para ele.

Cada venda já precisa carregar (e hoje carrega): `saleNumber`, `createdAt`,
`total`, `paymentMethod`, `user`, `customer`, `status`, `cashRegisterId`.

---

## 6. Permissões

Iguais às de hoje, sem exceção nova:

| Ação | ADMIN | SELLER |
|---|---|---|
| `GET /cash-registers` (histórico) | ✅ | ❌ 403 |
| `GET /cash-registers/:id` do próprio turno | ✅ | ✅ |
| `GET /cash-registers/:id` de outro operador | ✅ | ❌ 403 |
| `GET /cash-registers/:id/movements` de outro | ✅ | ❌ 403 |
| Fechar turno de outro operador | ✅ | ❌ 403 |

O front esconde o que o perfil não pode ver; **quem barra é o backend**.

---

## 7. Cenário de validação

Caixa aberto com **R$ 200**, quatro vendas: R$ 100 dinheiro, R$ 150 Pix,
R$ 200 crédito, R$ 50 débito.

Resposta esperada em `totals`:

```json
{
  "openingAmount": 200,
  "cashSales": 100,
  "salesByMethod": { "CASH": 100, "PIX": 150, "CREDIT_CARD": 200, "DEBIT_CARD": 50,
                     "TRANSFER": 0, "OTHER": 0 },
  "cardSales": 250,
  "otherSales": 0,
  "totalSales": 500,
  "salesCount": 4,
  "expectedAmount": 300
}
```

`expectedAmount = 300` (200 de abertura + 100 em espécie) — **não** 700. Este é
o assert que importa: se Pix ou cartão vazarem para o esperado da gaveta, o
operador vai procurar dinheiro que nunca existiu.

Coberto no front por `src/lib/cash/breakdown.test.ts`.
