# CONTRACT DELTA — Gestão de metas

Escrito pelo **frontend**. A tela `/metas` já está no ar com criação, progresso,
histórico e resultado apurado, e **funciona hoje sem endpoint novo**: o
resultado de cada janela é calculado a partir de dados reais que o backend já
expõe. O que falta é a **persistência** de nome, responsável e encerramento
manual.

Mesmo padrão de `CONTRACT-DELTA-FORNECEDORES.md` e `CONTRACT-DELTA-PERMISSOES.md`.

---

## 1. O que a tela já faz sem backend novo

| Informação | De onde sai hoje |
|---|---|
| Metas cadastradas | `GET /goals` |
| Progresso da meta vigente | `GET /goals/current` |
| **Resultado de uma janela encerrada** | `GET /analytics/overview?startDate&endDate` na janela da meta |
| Atingida / não atingida | comparação do realizado com `targetValue` |
| Percentual alcançado, quanto faltou | aritmética sobre os dois valores acima |
| Data de conclusão (automática) | `endDate` da janela |

O ponto que destrava o histórico: `/analytics/overview` devolve `revenue`,
`profit` e `salesCount` de **qualquer** janela — exatamente as três métricas que
uma meta pode ter. O front não soma venda nenhuma; ele compara agregado pronto
com alvo. Implementação em `src/lib/goals/derive.ts` (funções puras, com testes
em `derive.test.ts`).

Teto de 24 janelas encerradas por carregamento (`HISTORY_RESULT_LIMIT`), para a
tela não disparar uma consulta por meta desde a fundação do bar.

### A aproximação que o backend pode eliminar

**O resultado é recalculado a cada visita.** Uma venda lançada com atraso
reescreve o resultado de uma meta que já fechou. Por isso o encerramento (§4)
grava `outcomeValue`: a partir dele, o histórico para de se reescrever.

---

## 2. `Goal` — campos novos

Todos **opcionais**. Ausentes, a tela se vira: sem `name` ela reconstrói o
rótulo ("Faturamento · mensal"), e sem `outcome` ela calcula o resultado.

```ts
interface GoalResponse {
  // ...campos atuais, inalterados
  name?: string;            // "Setembro do sertanejo"
  description?: string;     // o que a meta significa
  ownerId?: string | null;  // responsável
  ownerName?: string;       // desnormalizado, para a tela não buscar usuário

  outcome?: "ACHIEVED" | "MISSED" | null;
  outcomeAt?: string | null;        // RFC3339
  outcomeNotes?: string;            // o motivo — ver §4
  outcomeValue?: number | null;     // realizado congelado no encerramento
  outcomeSource?: "AUTOMATIC" | "MANUAL" | null;
}
```

### Como o front detecta que o backend ainda não aplica

Depois de salvar, se a resposta vier **sem** a chave `name` e o front tiver
mandado um, ele avisa o administrador (`warnIfFieldsDropped`, em
`src/hooks/useGoals.ts`). Quando implementar, **ecoe os campos na resposta**.

A tela também mostra um aviso fixo quando *nenhuma* meta carregada traz
`name` nem `outcome` — o sinal de que o módulo inteiro ainda não existe.

---

## 3. `period: "CUSTOM"` — janela livre

Hoje a janela é derivada de `period` + `referenceDate`. Falta a janela digitada
ponta a ponta, que é como uma meta de campanha nasce (“01/09 a 30/09”).

```jsonc
POST /goals
{
  "period": "CUSTOM",
  "metric": "REVENUE",
  "targetValue": 50000,
  "startDate": "2026-09-01",   // obrigatório quando period = CUSTOM
  "endDate": "2026-09-30",     // idem; deve ser >= startDate
  "name": "Setembro do sertanejo",
  "description": "…",
  "ownerId": "usr_123"
}
```

Nos períodos fixos, `startDate`/`endDate` continuam sendo **ignorados** no
request e **calculados** pelo backend, como hoje.

### `PATCH /goals/:id` — necessário por causa do `CUSTOM`

O upsert por `período + métrica + janela` deixou de ser endereço único: duas
campanhas podem coexistir no mesmo mês. Sem edição por id, não há como dizer
qual delas mudar.

- `POST /goals` — continua sendo upsert para `DAILY`/`WEEKLY`/`MONTHLY`, e
  criação para `CUSTOM`.
- `PATCH /goals/:id` — edição. Campos ausentes ficam como estão.

Duas metas `CUSTOM` com a mesma métrica e janelas sobrepostas **são permitidas**:
o bar pode ter uma meta de faturamento do mês e uma do fim de semana ao mesmo
tempo. O `GET /goals/current` deve devolver as duas.

---

## 4. Encerramento manual

```
POST   /goals/:id/outcome     { outcome, notes?, value? }  -> Goal
DELETE /goals/:id/outcome                                   -> Goal
```

O sistema já calcula sozinho se a meta bateu. Este endpoint existe para o caso
que a aritmética não enxerga: o evento cancelado, a meta que perdeu o sentido no
meio do mês, a venda que entrou por fora do sistema.

- **A decisão manual vence o cálculo.** Uma meta marcada como `MISSED` continua
  `MISSED` mesmo que o realizado passe do alvo depois.
- `value` é o realizado no momento do encerramento. Gravar congela o histórico
  (ver §1). Ausente, o backend usa o que ele mesmo calcula.
- `outcomeSource` deve vir `MANUAL` neste caminho, e `AUTOMATIC` quando o
  próprio backend fechar a janela.
- `notes` é o motivo. O front **exige** texto quando `outcome = MISSED`: um
  histórico de metas perdidas sem explicação não permite comparar desempenho
  depois — que é para o que o histórico existe. O backend pode aceitar vazio;
  a regra dura é da tela.
- `DELETE` reabre: descarta o encerramento manual e devolve a meta ao cálculo
  automático. Só faz sentido para `outcomeSource = MANUAL`, e é assim que a tela
  oferece o botão.
- Admin-only, ou melhor: quem tiver `goals.manage` no modelo de
  `CONTRACT-DELTA-PERMISSOES.md`.

### Encerramento automático

Quando a janela fecha, o backend pode gravar `outcome` sozinho
(`outcomeSource: "AUTOMATIC"`, `outcomeValue` = realizado apurado,
`outcomeAt` = fim da janela). Isso torna o histórico estável sem depender de
ninguém clicar em nada — e é o que a tela já supõe ao mostrar
"concluída em {endDate}" para metas fechadas por conta.

---

## 5. `GET /goals` — o que o histórico precisa

A listagem precisa devolver **também as metas de janelas encerradas** (é o que
alimenta o histórico), o que já acontece hoje. Dois filtros ajudariam a tela a
parar de carregar tudo:

```
GET /goals?status=active|finished
GET /goals?outcome=ACHIEVED|MISSED
```

Nenhum dos dois é bloqueante: enquanto não existirem, o front separa em memória
o que veio da listagem.

---

## 6. Enquanto isso não existe

- Criar, editar, remover, acompanhar progresso e consultar histórico:
  **funcionam**, com números reais.
- **Nome e responsável** não são gravados — a tela avisa e continua identificando
  a meta pelo tipo e período.
- **Descrição** é gravada: o formulário a envia também em `notes`, que o backend
  já persiste. A leitura prefere `description` e cai em `notes`, então nada se
  perde quando o campo próprio chegar.
- **Marcar como atingida / não atingida** chama `POST /goals/:id/outcome` e
  recebe 404. O erro aparece normalmente ao usuário, e o aviso no topo da tela
  explica por quê.
