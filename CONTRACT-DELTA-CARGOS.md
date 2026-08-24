# CONTRACT DELTA — Cargos e permissões

Escrito pelo **frontend**. O front já está no ar com os cinco cargos e **não
quebra enquanto o backend não migrar**: cargo que ele não conhece simplesmente
não recebe permissão nenhuma, e a pessoa vê a tela vazia com o aviso de sem
acesso — em vez de o front assumir um padrão generoso e liberar o que o servidor
depois recusa com 403.

Mesmo padrão de `CONTRACT-DELTA-FORNECEDORES.md` e `CONTRACT-DELTA-PERMISSOES.md`.

---

## 1. Os cinco cargos

O enum `Role` passa de dois para cinco valores. **Os literais são estes**, e o
front os compara por igualdade exata:

| Literal | Nome na tela |
|---|---|
| `ADMIN` | Administrador |
| `MANAGER` | Gerente |
| `FINANCE` | Financeiro |
| `CASHIER` | Caixa |
| `SELLER` | Vendedor |

Se o backend escolher outros literais (`GERENTE`, `FINANCEIRO`…), avise: são duas
linhas em `src/types/common.ts` e `src/lib/permissions.ts`, mas **têm de bater**.

---

## 2. A migração — o ponto que exige acordo

`SELLER` **já existe** e hoje significa "quem opera o balcão": vende, lança
comanda, abre a gaveta, faz sangria e fecha o próprio turno.

Na estrutura nova esse conjunto pertence a **`CASHIER`**. `SELLER` passa a ser o
vendedor de salão: atende e vende, **mas não toca na gaveta**.

Ou seja: o cargo `CASHIER` foi montado para receber, sem perda, exatamente o
conjunto que os usuários `SELLER` de hoje têm.

> **A migração necessária é `SELLER` → `CASHIER`** para todos os usuários já
> cadastrados.
>
> Sem ela, todo mundo que hoje abre e fecha caixa deixa de conseguir, sem que
> ninguém tenha mudado nada de propósito. Com ela, ninguém perde nada.

Depois da migração, `SELLER` fica livre para o significado novo e é atribuído
manualmente a quem for garçom de salão.

O teste `permissions.test.ts > CAIXA herda exatamente o conjunto do antigo
operador de balcão` trava esse conjunto: se alguém mexer nele, a migração deixa
de ser sem-perda e o teste quebra.

---

## 3. Conjunto de cada cargo

`ADMIN` recebe tudo por regra e não é listado. Os demais:

| Capability | MANAGER | FINANCE | CASHIER | SELLER |
|---|:--:|:--:|:--:|:--:|
| `sales.create` | ✅ | — | ✅ | ✅ |
| `sales.view` | ✅ | ✅ | ✅ | ✅ |
| `sales.cancel` | ✅ | — | — | — |
| `tabs.operate` | ✅ | — | ✅ | ✅ |
| `products.view` | ✅ | ✅ | ✅ | ✅ |
| `products.manage` | ✅ | — | — | — |
| `categories.manage` | ✅ | — | — | — |
| `customers.view` | ✅ | ✅ | ✅ | ✅ |
| `customers.manage` | ✅ | — | ✅ | ✅ |
| `inventory.view` | ✅ | ✅ | ✅ | — |
| `inventory.adjust` | ✅ | — | — | — |
| `suppliers.manage` | ✅ | — | — | — |
| `cash.open` | ✅ | ✅ | ✅ | — |
| `cash.close` | ✅ | ✅ | ✅ | — |
| `cash.movement` | ✅ | ✅ | ✅ | — |
| `cash.history` | ✅ | ✅ | — | — |
| `cash.reopen` | — | — | — | — |
| `dashboard.view` | ✅ | ✅ | — | — |
| `analytics.view` | ✅ | ✅ | — | — |
| `goals.manage` | ✅ | ✅ | — | — |
| `financial.view` | ✅ | ✅ | — | — |
| `expenses.manage` | ✅ | ✅ | — | — |
| `reports.generate` | ✅ | ✅ | — | — |
| `loyalty.operate` | ✅ | — | ✅ | ✅ |
| `loyalty.configure` | ✅ | — | — | — |
| `users.manage` | — | — | — | — |
| `audit.view` | — | — | — | — |
| `settings.manage` | — | — | — | — |

Três decisões que valem explicação, porque não são óbvias no quadro:

- **`cash.reopen` é só do ADMIN.** Reabrir turno fechado desfaz uma conferência
  já assinada. Se o gerente puder reabrir o próprio erro, a conferência deixa de
  valer como conferência.
- **`FINANCE` não tem `sales.create`.** Quem confere o caixa não é quem opera a
  venda. Num bar pequeno essa separação é o único controle interno real que dá
  para manter.
- **`MANAGER` não tem `audit.view`.** A trilha existe para auditar inclusive o
  gerente.

---

## 4. Operar o turno de outra pessoa

`canOperateRegister(role, userId, ownerId)` no front autoriza **ADMIN e MANAGER**
a mexer em turno alheio; `FINANCE`, `CASHIER` e `SELLER` só no próprio.

O backend já aplica essa regra dentro da transação para ADMIN (ver
`CONTRACT-DELTA-AJUSTES`, seção 1) — **falta incluir MANAGER**. O motivo é
prático: fechar o caixa do operador que foi embora sem fechar não pode depender
de o dono do bar aparecer às duas da manhã.

`FINANCE` fica de fora de propósito: ele confere o que foi fechado, e quem
confere não deveria poder fechar pelo outro.

---

## 5. Fornecedor do produto (integridade)

O front deixou de aceitar digitação livre: o campo fornecedor do produto é uma
lista fechada, montada a partir do cadastro de fornecedores, mais a opção
**"Sem fornecedor"**.

A única entrada fora do cadastro é o valor **já gravado naquele produto** quando
ele aponta para alguém inativo ou inexistente — marcado na tela como `(inativo)`
ou `(não cadastrado)`. Ela existe para não destruir o vínculo quando o
administrador abre a tela só para corrigir o preço; não é selecionável para
outro produto.

**O backend precisa validar do lado dele.** `POST/PATCH /products` com um
`supplierName` que não existe no cadastro deve responder `VALIDATION_ERROR`, não
gravar. O front esconder a opção é conveniência de interface — a integridade é
do servidor.

Enquanto `/api/v1/suppliers` não existir, a lista cai no modo derivado (nomes já
usados no catálogo) e o vínculo continua sendo texto. Ver
`CONTRACT-DELTA-FORNECEDORES.md`.

---

## 6. Auditoria

O front já traduz e destaca estas ações; elas precisam ser gravadas:

| Ação | Quando | Rótulo na tela |
|---|---|---|
| `USER_ROLE_CHANGED` | cargo do usuário mudou | Cargo alterado |
| `USER_PERMISSIONS_UPDATED` | o delta individual foi salvo | Permissões ajustadas |
| `PERMISSION_GRANTED` | uma capability foi liberada | Permissão concedida |
| `PERMISSION_REVOKED` | uma capability foi bloqueada | Permissão removida |
| `USER_ROLE_MIGRATED` | conversão `SELLER` → `CASHIER` da migração | Cargo convertido pelo sistema |

Cargo e permissão têm ação própria, separada de `USER_UPDATED`, porque trocar o
telefone de alguém e trocar o acesso de alguém chegavam na trilha com o mesmo
rótulo — e só a segunda muda o que a pessoa pode fazer.

Ação nova que não estiver nesta lista **também sai em português**: o front
traduz a constante termo a termo (entidade + verbo, com concordância). O
`description` de cada registro, porém, é texto livre gravado pelo backend — esse
precisa sair em pt-BR de lá.

---

## 7. O que NÃO muda

- O modelo de ajuste individual (`granted` / `revoked`) continua igual, e
  continua sendo um delta relativo ao cargo. Ver `CONTRACT-DELTA-PERMISSOES.md`.
- O catálogo de capabilities não ganhou nem perdeu nenhum item.
- Nenhum endpoint muda de assinatura por causa deste documento.
