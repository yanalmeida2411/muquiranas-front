# CONTRACT DELTA — Permissões individuais

Escrito pelo **frontend**. A tela de usuários já está no ar com o editor de
permissões (`/usuarios` → menu do usuário → **Permissões**) e **não quebra sem
endpoint novo**: enquanto o backend ignorar o campo, o usuário continua com
exatamente o acesso do cargo e o front avisa o administrador, em vez de dizer
"salvo" sobre uma permissão que não foi aplicada.

Mesmo padrão de `CONTRACT-DELTA-FORNECEDORES.md` e `CONTRACT-DELTA-CAIXA.md`.

---

## 1. A regra que o front assume

O modelo tem **duas camadas**, e a segunda é um **delta** sobre a primeira:

1. **Cargo** (`role`) — o padrão. `ADMIN` pode tudo, `SELLER` pode o conjunto de
   balcão. Nada muda aqui.
2. **Ajuste individual** (`permissions`) — `granted` libera o que o cargo não dá,
   `revoked` tira o que o cargo dá.

```
efetivo(usuário, ação) =
    revoked.contém(ação)  -> false      // bloquear vence liberar
  : granted.contém(ação)  -> true
  : padrãoDoCargo(role, ação)
```

**Delta, e não lista fechada.** Uma lista fechada congela o usuário no dia em que
foi salva: uma capability criada depois não chegaria a ninguém sem reeditar todo
mundo. Com delta, o cargo continua sendo a regra e o ajuste continua sendo
exceção — visível como tal na tela ("liberado" / "bloqueado").

Implementação de referência: `src/lib/permissions.ts` (funções puras, com testes
em `permissions.test.ts` — inclusive o teste de ida e volta do delta).

---

## 2. `UserResponse` — campo novo

```ts
interface UserResponse {
  // ...campos atuais, inalterados
  permissions?: {
    granted: Capability[];   // liberado além do cargo
    revoked: Capability[];   // bloqueado apesar do cargo
  };
}
```

- **Ausente** significa "segue o cargo". Nenhuma migração de dados é necessária:
  todo usuário existente continua funcionando como hoje.
- `granted` e `revoked` são **conjuntos**, sem ordem significativa e sem
  repetição. O front sempre manda os dois, mesmo vazios.
- Um mesmo valor nos dois arrays não é erro de validação — significa
  **bloqueado**, pela regra acima.

O campo aparece em `GET /users`, `GET /users/:id`, `GET /auth/me` e no retorno de
`POST`/`PATCH /users`. O `/auth/me` é o mais importante: é dele que a sessão do
próprio usuário monta o menu.

---

## 3. `PATCH /users/:id` — aceitar `permissions`

```jsonc
{
  "permissions": {
    "granted": ["analytics.view"],
    "revoked": ["cash.close"]
  }
}
```

- Substitui o delta inteiro (não faz merge). `{"granted": [], "revoked": []}` é
  como o front diz "volte ao padrão do cargo".
- Capability desconhecida: rejeitar com `400 VALIDATION_ERROR`, apontando o valor.
  Ignorar em silêncio faria o administrador achar que salvou.
- Admin-only, como o resto de `/users`.

`POST /users` aceita o mesmo campo, opcional.

### Como o front detecta que o backend ainda não aplica

Depois do `PATCH`, se a resposta vier **sem** a chave `permissions` e o front
tiver mandado um ajuste, ele mostra um aviso explícito ao administrador
(`useUpdateUserPermissions`, em `src/hooks/useUsers.ts`). Por isso: quando
implementar, **ecoe o campo na resposta**, mesmo vazio.

---

## 4. O que o backend precisa passar a validar — o item central

> Esconder um botão é conveniência de interface. **Quem barra é o servidor.**

Hoje a autorização é por cargo. Ela precisa passar a ser por **efetivo**
(cargo + delta), com a mesma função do bloco 1, no middleware/guard que já
existe. Um `SELLER` com `analytics.view` liberado deve receber `200` em
`GET /analytics/*`; um `ADMIN` com `settings.manage` bloqueado deve receber
`403 FORBIDDEN` em `PATCH /settings` — mesmo chamando pelo curl, sem passar pela
tela.

Mapa de capability → rotas que o front assume protegidas:

| Capability | Rotas |
|---|---|
| `sales.create` | `POST /sales` |
| `sales.view` | `GET /sales`, `GET /sales/:id` |
| `sales.cancel` | `POST /sales/:id/cancel` |
| `tabs.operate` | `/tabs/*` |
| `products.view` | `GET /products*` |
| `products.manage` | `POST`/`PATCH`/`DELETE /products` |
| `categories.manage` | escrita em `/categories` |
| `customers.view` | `GET /customers*` |
| `customers.manage` | escrita em `/customers` |
| `inventory.view` | `GET /inventory/*` |
| `inventory.adjust` | escrita em `/inventory/*` |
| `cash.open` | `POST /cash-registers` |
| `cash.close` | `POST /cash-registers/:id/close` (mantida a regra do dono do turno) |
| `cash.movement` | `POST /cash-registers/:id/movements` |
| `cash.history` | `GET /cash-registers` |
| `cash.reopen` | `POST /cash-registers/:id/reopen` |
| `dashboard.view` | `/dashboard/*` |
| `analytics.view` | `/analytics/*` |
| `goals.manage` | `/goals/*` |
| `financial.view` | `/dashboard/financial`, `/expenses` (leitura) |
| `expenses.manage` | escrita em `/expenses` |
| `reports.generate` | `/reports/*` |
| `loyalty.operate` | operação de `/loyalty/*` |
| `loyalty.configure` | configuração e recompensas de `/loyalty/*` |
| `suppliers.manage` | `/suppliers/*` |
| `users.manage` | `/users/*` |
| `audit.view` | `/audit/*` |
| `settings.manage` | escrita em `/settings` |

O catálogo completo, com rótulo e descrição de cada capability, está em
`CAPABILITY_GROUPS` (`src/lib/permissions.ts`). **Não há capability sem tela
correspondente**: permissão que não muda nada na prática só serve para o
administrador achar que protegeu algo.

---

## 5. Duas travas que o front já aplica — e que o backend deve repetir

1. **Ninguém tira `users.manage` de si mesmo.** Sem isso, um clique no próprio
   cadastro tranca a única porta de volta e a correção passa a exigir acesso ao
   banco. O front desabilita o controle (`SELF_LOCKED_CAPABILITIES`); o backend
   deve recusar com `400`/`422` se a requisição vier assim mesmo.
2. **A rota inicial segue o efetivo, não o cargo.** Um `ADMIN` com
   `dashboard.view` bloqueado é mandado para o PDV, e não para o dashboard que
   acabou de recusá-lo (`homeFor`). Isso é só do front — está aqui porque explica
   por que o backend não pode presumir "ADMIN ⇒ dashboard".

---

## 6. Enquanto isso não existe

- O front manda `permissions` no `PATCH` e mostra o aviso descrito em §3 se o
  campo não voltar.
- O menu, as páginas e os botões já respeitam o efetivo — quem tiver
  `analytics.view` liberado vê o item de Analytics no menu **agora**.
- Como o backend ainda decide por cargo, a chamada correspondente responderá
  `403`. A tela mostra o erro normalmente, sem quebrar. É por isso que o item 4
  é o que realmente importa: até ele existir, a permissão individual é
  **decorativa**.
