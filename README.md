<h1 align="center">Muquiranas Bar — PDV</h1>

<p align="center">
  Sistema de ponto de venda e gestão para bar — frontend.<br>
  Next.js 14 · TypeScript · Tailwind · TanStack Query
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-3.4-06B6D4?logo=tailwindcss&logoColor=white">
  <img alt="TanStack Query" src="https://img.shields.io/badge/TanStack%20Query-v5-FF4154?logo=reactquery&logoColor=white">
  <img alt="Vitest" src="https://img.shields.io/badge/Vitest-255%20testes-6E9F18?logo=vitest&logoColor=white">
</p>

---

## Sobre

PDV completo para um bar real: venda de balcão, comandas de salão, controle de caixa
por turno, estoque, fidelidade, metas e análise de faturamento — 19 telas, controle de
acesso por cargo, tema claro e escuro e operação que continua funcionando quando a
internet cai. Interface inteiramente em português do Brasil.

O backend é uma API Go em repositório separado: **`muquiranas-back`**. Este
repositório é só o frontend.

<!-- Screenshots: adicione as imagens em docs/screenshots/ e referencie aqui.
     Sugestão de ordem: PDV, Dashboard, Fechamento de caixa, Analytics. -->

---

## Stack

| Camada | Escolha |
|---|---|
| Framework | Next.js 14 (App Router) |
| Linguagem | TypeScript (strict, zero `any`) |
| Estilo | Tailwind CSS v3 — tema claro e escuro, por token CSS |
| Componentes | Primitivos Radix customizados (padrão shadcn/ui) |
| Ícones | Lucide React |
| Estado global | Zustand |
| Dados / cache | TanStack Query v5 |
| Formulários | React Hook Form + Zod |
| Tabelas | TanStack Table v8 |
| Gráficos | Recharts |
| Toasts | Sonner |
| Datas | date-fns + date-fns-tz (pt-BR, America/Sao_Paulo) |
| Testes | Vitest + Testing Library |

---

## Rodando localmente

Pré-requisitos: **Node 20+** e o backend no ar em `http://localhost:8080`.

```bash
git clone https://github.com/<usuario>/muquiranas-front.git
cd muquiranas-front

npm install
cp .env.local.example .env.local   # ajuste a URL da API se precisar
npm run dev                        # http://localhost:3000
```

Credenciais do seed: **`admin@pdv.com` / `admin123`**.

### Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm start` | Sobe o build de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Suíte Vitest |
| `npm run format` | Prettier |

### Variáveis de ambiente

```env
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
NEXT_PUBLIC_STORE_NAME=Muquiranas Bar
```

---

## Telas

| Rota | O que faz | Quem acessa |
|---|---|---|
| `/login` | Autenticação em duas áreas (marca à esquerda, formulário à direita); token persistido em `localStorage` | — |
| `/` | Dashboard: métricas, metas, gráficos, insights, comandas abertas e caixa | todos |
| `/pdv` | **Tela principal** — busca, carrinho, descontos, cliente, pagamento, cupom, fila offline | todos |
| `/comandas` · `/comandas/[id]` | Comandas do salão: lançamento, transferência de item, divisão de conta, fechamento | todos |
| `/caixa` | Abertura, sangria, suprimento, ajuste, fechamento com conferência e histórico de turnos | todos (o vendedor só no próprio turno; histórico e caixas de terceiros: admin) |
| `/vendas` · `/vendas/[id]` | Histórico com filtros; detalhe com cupom e cancelamento | todos (cancelar: admin) |
| `/produtos` | Catálogo, filtros, formulário com preview de margem e validade | leitura: todos · escrita: admin |
| `/categorias` | CRUD de categorias com contagem de produtos | leitura: todos · escrita: admin |
| `/clientes` · `/clientes/[id]` | Cadastro, perfil comportamental, histórico e extrato de pontos | todos (perfil: admin) |
| `/estoque` | Visão geral, movimentações e alertas (`?tab=alertas` abre direto) | leitura: todos · ajuste: admin |
| `/fornecedores` · `/fornecedores/[id]` | Cadastro, histórico de compras, produtos mais comprados e totais por fornecedor | admin |
| `/analytics` | Movimento, rentabilidade, clientes, projeção e insights | admin |
| `/metas` | Metas de faturamento, lucro e quantidade, com projeção de atingimento | admin |
| `/financeiro` | Receitas, despesas, resultado e composição do lucro | admin |
| `/fidelidade` | Recompensas, resgates, extrato de pontos e ranking | todos (configurar: admin) |
| `/relatorios` | Sete relatórios: cinco em PDF gerado pelo servidor, dois com prévia na tela e impressão | admin · gerente · financeiro |
| `/usuarios` | Gestão de operadores, cargos e permissões individuais | admin |
| `/auditoria` | Quem fez o quê e quando, com filtros | admin |
| `/configuracoes` | Dados do estabelecimento, alertas e regras de fidelidade | leitura: todos · **escrita: admin** (vendedor vê em somente leitura) |

### Atalhos do PDV

| Tecla | Ação |
|---|---|
| `F2` | Focar a busca de produto |
| `F10` | Selecionar cliente |
| `F12` | Finalizar venda (e confirmar no modal) |
| `Enter` | Adicionar o primeiro resultado da busca |

Implementados em `src/hooks/useHotkeys.ts`. Foi escrito à mão de propósito: as teclas
de função colidem com atalhos do navegador e precisam de `preventDefault` confiável,
além de continuar funcionando com o cursor dentro do campo de busca — que é onde o
operador fica o tempo todo.

---

## Organização

```
src/
├── app/
│   ├── (auth)/login/          # Rota pública
│   └── (dashboard)/           # Rotas protegidas (sidebar + header)
├── components/
│   ├── ui/                    # Primitivos (button, dialog, select, ...)
│   ├── common/                # DataTable, Pagination, ConfirmDialog, ...
│   ├── reports/               # Folha A4, prévia de impressão e os relatórios gerais
│   ├── layout/                # Sidebar, Header, PageHeader
│   ├── charts/                # Paleta por tema (useChartTheme) e tooltip
│   ├── auth/ pdv/ dashboard/ products/ customers/ inventory/ financial/
│   ├── tabs/ cash/ analytics/ loyalty/ goals/ users/ receipt/
├── hooks/                     # Um arquivo por domínio; nenhum fetch em componente
├── lib/
│   ├── api/                   # client.ts + um módulo por recurso
│   ├── utils/                 # currency, date, masks, labels, product, loyalty, analytics, audit, id
│   ├── permissions.ts         # Capabilities por perfil
│   └── validations/           # Schemas Zod
├── store/                     # authStore, pdvStore, uiStore (sidebar + tema), offlineQueueStore
└── types/                     # Espelham o contrato do backend
```

---

## Decisões que valem saber

- **O front nunca envia preço.** `POST /sales` manda só `productId` e `quantity`; a API
  resolve `salePrice`, grava o snapshot e é a única autoridade sobre os totais. Os
  valores do carrinho existem só para retorno visual imediato.

- **Uma chave de idempotência por tentativa de venda.** O carrinho gera um UUID no
  primeiro `toSalePayload()` e o mantém enquanto nada mudar; qualquer alteração no
  carrinho, cliente, pagamento ou desconto o descarta. É isso que faz um retry após
  timeout ser reconhecido pelo servidor como a *mesma* venda em vez de cobrar duas
  vezes. A chave persiste junto do carrinho, então um F5 no meio da falha não quebra
  a garantia.

- **Quem fecha o caixa é quem operou — e a supervisão fecha o que ficou aberto.**
  Capability responde pelo *cargo* (`cash.close`); quem responde "este turno é
  dele?" é `canOperateRegister(role, userId, ownerId)`. Administrador e gerente
  passam por qualquer turno, que é o único jeito de fechar o caixa do operador que
  foi embora sem fechar. O financeiro vê todos os turnos mas não fecha o dos
  outros: quem confere não deveria poder fechar pelo outro. O backend aplica a
  mesma regra dentro da transação e responde 403 no turno alheio.

- **Os insights não confiam no `link` do backend.** As rotas que a API emite
  (`/analytics/movimento`, `/analytics/cesta`, `/produtos/:id`) nunca existiram
  aqui — abas de analytics são estado da própria página e produto não tem tela de
  detalhe. `lib/utils/insights.ts` traduz para as rotas reais, cai no tipo do
  insight quando o link não serve, e **devolve `null` quando o perfil não pode
  abrir o destino** — um clique morto é melhor do que um "sem permissão".

- **O carrinho nunca é espremido.** A lista de itens tem piso de altura e o bloco
  de opções (cliente, participantes, pagamento, observação) encolhe e rola por
  dentro; total e "FINALIZAR VENDA" ficam fora da área rolável. Nome de produto
  quebra em duas linhas em vez de ser cortado: num bar, "Caipirinha de Maracujá"
  e "Caipirinha de Morango" só se distinguem no fim da frase.

- **Permissões escondem, não autorizam.** `lib/permissions.ts` decide o que cada perfil
  *vê*. Quem decide o que cada perfil *pode* é o backend, que responde 403. Nunca
  colocar aqui uma verificação que o servidor não faça também.

- **Um único ponto de verdade para erro.** `lib/api/errors.ts` normaliza qualquer falha
  num `ApiError` com `.message` em português, pronto para o toast. `VALIDATION_ERROR`
  vira erro de campo no React Hook Form.

- **401 derruba a sessão** de qualquer lugar: o client limpa o token e o `Providers`
  redireciona para `/login?expired=1`.

- **Analytics não é calculado aqui.** Todas as agregações vêm prontas do backend, com
  os buckets de hora e dia da semana já convertidos para `America/Sao_Paulo` no banco.
  `hour` chega 0–23 local e `weekday` 0–6 com 0 = domingo. Reconverter no cliente faria
  "sexta 23h" virar "sábado 02h".

- **Cores de gráfico validadas, não escolhidas no olho.** Os hexadecimais em
  `components/charts/palette.ts` passaram no validador de paleta (banda de
  luminosidade, croma, separação para daltonismo e contraste) — o conjunto claro
  contra `#FFFFFF`, o escuro contra `#161C19`. Barras rankeadas usam uma cor só:
  cada linha já tem rótulo, então a identidade nunca depende da cor. O mapa de
  movimento usa uma rampa **sequencial** de uma matiz só; célula sem venda usa o
  cinza da grade, porque "zero" não é "pouco". O verde da identidade não entra
  como slot de série — cor de marca dentro do gráfico faz o leitor procurar
  significado de marca onde só há "série 1".

- **O fornecedor do produto é escolhido, não digitado.** O produto guarda o
  fornecedor como *nome* — assim está no contrato, porque o catálogo nasceu antes
  do cadastro de fornecedores. Digitado à mão, isso produzia "Distribuidora ABC",
  "distribuidora abc" e "Distrib. ABC" como três fornecedores diferentes, e a tela
  de fornecedores agrupa exatamente por esse campo: cada variação virava uma linha
  própria, com o histórico de compras partido entre elas. A lista é fechada. A
  única entrada que não vem do cadastro é o valor **já gravado naquele produto**
  quando ele aponta para alguém inativo ou inexistente — marcada como `(inativo)`
  ou `(não cadastrado)`, e presente para que abrir a tela só para corrigir o preço
  não destrua o vínculo existente. Esconder a opção é conveniência: a integridade
  é do servidor, que recusa `supplierName` fora do cadastro.

- **A impressão desmonta o diálogo, não só esconde o resto.** A prévia do
  relatório vive num `Dialog` — `position: fixed`, `transform`, `max-height: 92vh`
  e um corpo com `overflow-y: auto`. Cada uma dessas quatro coisas estraga o papel
  de um jeito diferente: o `overflow` recorta o conteúdo (só a primeira tela ia
  para a impressora), o `max-height` não deixa o que paginar, o `transform` cria
  um bloco de contenção que rouba o `position: absolute` da folha, e a aplicação
  escondida atrás continua *ocupando altura* — daí as folhas em branco no fim.
  A folha de estilo de impressão anula os quatro. Nada disso vale na tela: a
  prévia continua sendo o diálogo rolável de sempre.

- **O header não carrega o nome do bar.** Ele saiu da faixa superior: não era
  informação — ninguém esquece em que bar está trabalhando — e ocupava a linha mais
  nobre da tela, ao lado dos dois únicos botões que o operador aperta o tempo todo.
  A marca continua na sidebar, onde é lida uma vez, no começo do turno. O que
  sobrou no header ou muda de estado ou leva a algum lugar.

- **O botão do menu mora no header, não dentro da sidebar.** Recolhida, a sidebar
  tem 64px e um botão ali dentro some entre os ícones — justamente no estado em que
  se precisa dele para voltar atrás. No header ele fica no único canto que não se
  move quando o menu abre ou fecha: abrir e fechar viram o mesmo gesto, no mesmo
  ponto. É também o único controle do header pintado com o verde de ação, o que o
  separa dos botões da direita sem precisar ser maior que eles.

- **O fechamento de caixa esconde o valor esperado até a contagem.** Se a tela
  mostrasse "esperado: R$ 842,50" ao lado do campo, o operador digitaria 842,50 sem
  contar a gaveta e a conferência viraria teatro. Ele conta primeiro; o confronto vem
  no segundo passo, com o número dele já registrado.

---

## Cargos e permissões

Cinco cargos, definidos pelo que a pessoa faz no bar — não por nível de hierarquia.

| Cargo | O que faz | Não faz |
|---|---|---|
| **Administrador** | Tudo | — |
| **Gerente** | Catálogo, estoque, fornecedores, metas, caixa de todos, relatórios e números | Usuários, configurações da empresa, auditoria, reabrir caixa |
| **Financeiro** | Confere caixa, despesas, resultado, analytics e relatórios | Vender, alterar catálogo, administrar o sistema |
| **Caixa** | PDV, comandas e o próprio caixa: abertura, sangria e fechamento | Ver o negócio, gerenciar cadastro |
| **Vendedor** | PDV, comandas e clientes | Tocar na gaveta do caixa |

Sobre o quadro, três decisões que não são óbvias:

- **Reabrir caixa é só do administrador.** Reabrir um turno fechado desfaz uma
  conferência já assinada. Se o gerente puder reabrir o próprio erro, a
  conferência deixa de valer como conferência.
- **O financeiro não vende.** Quem confere o caixa não é quem opera a venda —
  num bar pequeno essa separação é o único controle interno real que dá para
  manter.
- **O gerente não vê a auditoria.** A trilha existe para auditar inclusive ele.

### Duas camadas, sempre

`lib/permissions.ts` decide o que cada cargo **vê**: menu, telas, botões. Quem
decide o que cada cargo **pode** é o backend, que responde 403. Nunca colocar
aqui uma verificação que o servidor não faça também.

Em cima do cargo existe um **ajuste individual** (`granted` / `revoked`), que é um
delta e não uma lista fechada — uma lista fechada congelaria a pessoa no dia em
que foi salva, e capability criada depois não chegaria a ninguém sem reeditar
todo mundo. O garçom que cobre o intervalo do caixa duas vezes por semana ganha
`cash.open` sem virar Caixa.

### Cargo desconhecido não vira acesso liberado

Se o backend publicar um cargo antes de o front conhecê-lo, `roleCan` responde
`false` em tudo: a pessoa vê a tela de sem-permissão. É chato, e é o lado certo
para errar — o contrário abriria o sistema por engano.

### A migração que precisa acontecer junto

`SELLER` existia e significava "quem opera o balcão". Na estrutura nova esse
conjunto passou a ser o cargo **Caixa**, montado para receber exatamente as
mesmas permissões, sem perda. **Os usuários existentes precisam ser migrados de
`SELLER` para `CASHIER`** — sem isso, todo mundo que hoje abre e fecha caixa
deixa de conseguir sem que ninguém tenha mudado nada de propósito.

O teste `CAIXA herda exatamente o conjunto do antigo operador de balcão` trava
esse conjunto: mexer nele quebra o teste antes de quebrar a migração. A
especificação completa está em [`CONTRACT-DELTA-CARGOS.md`](CONTRACT-DELTA-CARGOS.md).

---

## Relatórios

Sete relatórios, por dois caminhos diferentes — e o cartão diz qual:

| Caminho | Relatórios | Como sai |
|---|---|---|
| **PDF do servidor** | Vendas, Financeiro, Estoque, Produtos, Clientes | A API monta o PDF e o navegador baixa com autenticação |
| **Prévia e impressão** | Caixas, Fornecedores (geral e individual) | O front monta a folha A4; o PDF sai por "Salvar como PDF" |

O segundo caminho é o mesmo mecanismo do cupom da venda: `window.print()` com a
folha `@media print` do `globals.css`. Não entra biblioteca de PDF no bundle para
desenhar tabela que o HTML já desenha, e o resultado sai com texto selecionável e
pesquisável — o que um PDF gerado por canvas não dá.

Caixas e fornecedores entraram por aí de propósito: os dois saem de endpoints que
já existem, então ficaram prontos sem esperar rota nova — e ganharam a prévia na
tela, que os relatórios do servidor não têm. Neles, o operador só descobre o que
pediu depois que o arquivo baixa.

O relatório de caixas mostra a separação por forma de pagamento, e o que o backend
ainda não separa sai como `—`, nunca como `R$ 0,00`. A diferença entre as duas
coisas é o relatório inteiro: "não recebi nada em Pix" e "não sei quanto foi em
Pix" não são a mesma informação na hora de conferir o mês.

---

## Tema claro e escuro

O bar troca de luz ao longo do turno: às cinco da tarde a tela clara é a legível,
à uma da manhã ela é a que cega. Os dois temas existem por isso, e o escolhido
fica salvo.

**A paleta é token, não hexadecimal espalhado.** `globals.css` declara os canais
(`--accent: 27 94 32`), `tailwind.config.ts` os consome como
`rgb(var(--accent) / <alpha-value>)` e todo componente lê a classe. Trocar de tema
é trocar um bloco de variáveis, não 130 arquivos — e `bg-danger/10`,
`ring-accent/60` e `border-border/50` continuam funcionando, o que não seria
possível se a variável guardasse `#C62828`.

**O escuro não é o claro invertido.** Inverter produziria um `#1B5E20` invisível
sobre fundo preto. Cada papel foi reescolhido:

| | Claro | Escuro | Por quê |
|---|---|---|---|
| Fundo | `#E8F5E9` | `#0E1311` | Grafite com um sopro de verde: mesmo produto, sem parecer "esverdeado" |
| Ação | `#1B5E20` sobre branco | `#66BB6A` com tinta escura | Verde escuro sobre fundo escuro não é acento, é camuflagem — o botão principal sumiria dentro do card |
| Texto | `#14261B` | `#E7EEE9` | Branco puro sobre grafite vibra na leitura longa de tabela, que é o que mais se faz aqui |
| PDV | um passo mais claro | um passo mais **fundo** | No escuro, o que separa a tela de venda do resto do app é ela ser mais funda |

O `#66BB6A` do modo escuro é um dos quatro hexadecimais da identidade: a marca não
muda, muda qual passo dela carrega a ação. A tinta em cima dele é escura
(`--accent-fg`), o que dá 9,1:1 e evita o verde-neon-com-texto-branco que faz um
sistema financeiro parecer um jogo.

**Persistência sem piscada.** A escolha vive no `uiStore` (Zustand + `persist`),
junto do estado da sidebar — nenhum mecanismo de estado global novo para guardar
uma string. Mas o React só sabe do tema salvo depois de hidratar, e isso daria uma
piscada branca de tela cheia a cada navegação para quem escolheu escuro. Um script
inline no `<head>` lê a **mesma chave** do `localStorage` e aplica a classe antes
do primeiro pixel; o `Providers` assume dali em diante, depois da reidratação.

**O que não segue o tema, de propósito:** o cupom, o relatório A4 e o painel da
tela de login. Os dois primeiros representam papel — imprimir o modo escuro
gastaria o toner num retângulo preto. O terceiro é a superfície da marca: como o
`--accent` clareia no modo escuro, o `text-white` que ali dá 8,6:1 cairia para
2,2:1 e o painel inteiro ficaria ilegível.

**Os gráficos precisaram de ponte.** O Recharts recebe cor como atributo de
apresentação do SVG, onde `var(--x)` não é resolvido — é a única parte do sistema
que não consegue ler o token. `useChartTheme()` devolve o conjunto concreto do tema
ativo, e os seis gráficos pedem a paleta em vez de importar constantes.

---

## Português do Brasil, inclusive no que o backend inventar

A interface é toda em pt-BR: datas em `dd/MM/yyyy às HH:mm`, valores em `R$` com
vírgula decimal, tudo no fuso `America/Sao_Paulo`.

O ponto que exigia cuidado é a **auditoria**, a única tela cujo conteúdo vem de
constantes que o backend cria: `SALE_CREATED`, `CASH_REGISTER_CLOSED`. O mapa em
`lib/utils/audit.ts` traduz o que existe hoje — mas bastava o backend publicar um
módulo novo para o inglês reaparecer sozinho no meio de um sistema em português.

Por isso a ação desconhecida também é traduzida, termo a termo: entidade + verbo,
com concordância de gênero (`CATEGORY_RESTORED` → "Categoria restaurada",
`PRODUCT_RESTORED` → "Produto restaurado"). Só sobra em inglês a palavra que não
está em nenhum dos dois vocabulários — e aí falta vocabulário, não idioma. A linha
nunca some: auditoria que omite evento não serve para auditar.

---

## Modo offline do PDV

O bar tem internet instável, então o PDV continua vendendo sem servidor — mas só o
que é seguro continuar fazendo.

| Operação | Offline? | Por quê |
|---|---|---|
| Registrar venda | **Sim**, vai para a fila | A chave de idempotência garante que reenviar não cobra duas vezes. O dinheiro já foi recebido; o registro é o que está atrasado. |
| Conferir estoque | **Não** | Vender offline é vender sem saber o saldo. O sistema aceita, mas não finge que verificou. |
| Fechar caixa · ajustar estoque · cancelar venda · resgatar pontos | **Não** | São operações de conferência e de saldo. Executá-las contra um estado desatualizado produz um número errado que ninguém consegue auditar depois. |

A conexão é verificada com um ping no `/health` da API, não com `navigator.onLine` —
num bar com Wi-Fi ligado e roteador sem link, o navegador responde "online" e o
operador acha que está tudo bem.

A fila vive no `localStorage` e sobrevive a fechar o navegador. Quando a conexão
volta, ela é drenada **em série** (paralelo faria vendas do mesmo produto disputarem
o mesmo estoque e gerarem recusas que, em sequência, não aconteceriam). Falha de rede
mantém a venda pendente; falha de regra (`INSUFFICIENT_STOCK`, produto inativo) marca
como recusada e mostra o motivo para o operador resolver.

---

## Cupom não fiscal

Após a venda, o toast oferece **Cupom**; no detalhe da venda há um botão dedicado. O
layout é de bobina térmica (72 mm úteis), monoespaçado e preto no branco, e a
impressão usa `window.print()` com a folha `@media print` do `globals.css`, que
esconde a aplicação e deixa apenas `[data-print-root]` visível. Sem popup e sem
dependência nova — em impressora térmica o driver do sistema resolve o resto.

O rodapé diz **CUPOM NÃO FISCAL** em destaque: o sistema é de controle interno e não
emite NF-e, e um comprovante que parece nota fiscal sem ser uma cria problema para o
dono do bar.

---

## Contrato com o backend

A referência viva da API é o **Swagger do backend** (`/swagger/index.html` no
`muquiranas-back`), complementado pelo contrato escrito e seus deltas. Os tipos em
`src/types/` espelham esses documentos; divergência encontrada se reporta, não se
improvisa.

Deltas escritos **pelo frontend** e versionados aqui — cada um especifica o que falta
no backend, e cada tela correspondente já funciona sem ele:

| Documento | Módulo | Estado sem o endpoint |
|---|---|---|
| [`CONTRACT-DELTA-FORNECEDORES.md`](CONTRACT-DELTA-FORNECEDORES.md) | Fornecedores | Modo derivado: histórico montado a partir de produtos e entradas de estoque |
| [`CONTRACT-DELTA-CAIXA.md`](CONTRACT-DELTA-CAIXA.md) | Caixa por forma de pagamento | O que o backend não separa aparece como `—`, com aviso na tela — nunca como `R$ 0,00` |
| [`CONTRACT-DELTA-METAS.md`](CONTRACT-DELTA-METAS.md) | Gestão de metas | Resultado calculado a partir de dados reais; falta só persistir nome, responsável e encerramento manual |
| [`CONTRACT-DELTA-PERMISSOES.md`](CONTRACT-DELTA-PERMISSOES.md) | Permissões individuais | Usuário mantém o acesso do cargo e o admin é avisado, em vez de um "salvo" que não foi aplicado |
| [`CONTRACT-DELTA-CARGOS.md`](CONTRACT-DELTA-CARGOS.md) | Cinco cargos, migração e integridade do fornecedor | Cargo desconhecido não recebe permissão nenhuma — a tela avisa em vez de liberar por engano |

Os módulos de comandas, caixa, fidelidade, analytics e cupom nasceram do mesmo
processo: delta escrito pelo front, implementado pelo backend, integrado sem
divergência.

---

## Testes

```bash
npm test
```

**255 testes** cobrindo a lógica que erra caro: aritmética de dinheiro e desconto,
máscaras e validação de documento, derivação do estado de estoque, normalização de erro
da API, o carrinho do PDV (incluindo o ciclo de vida da chave de idempotência), a fila
offline, as regras do programa de pontos, a matriz dos cinco cargos e a tradução da
auditoria — esta última porque é a única tela alimentada por constantes que o backend
cria, e o teste é o que garante que um módulo novo não reintroduza inglês na interface.

O ambiente padrão é `node` de propósito — a maioria dos testes é de lógica pura e não
toca no DOM. Subir jsdom para todos custava ~20 s por worker neste caminho e os workers
estouravam o timeout de inicialização. Testes de componente declaram o ambiente no
próprio arquivo com `/** @vitest-environment jsdom */`.

---

## Roadmap

- **Testes de componente.** A suíte cobre lógica pura; os fluxos de fechamento de caixa
  e de divisão de conta são exercitados só por tipo e por revisão, não por teste.
- **Cadastro de fornecedor completo** — depende de `/api/v1/suppliers` no backend
  (especificação em `CONTRACT-DELTA-FORNECEDORES.md`). Enquanto ele não existe, o
  seletor de fornecedor do produto cai no modo derivado: lista os nomes já usados
  no catálogo, em vez do cadastro.
- **Migração `SELLER` → `CASHIER`** — é do backend, e precisa acontecer antes de
  o sistema entrar em produção. Ver `CONTRACT-DELTA-CARGOS.md`.
- **Sugestão de combo no PDV** a partir de `/analytics/product-pairs` — os dados já
  existem, a sugestão na tela de venda não.
- **Grade de favoritos no PDV** (atalho para os mais vendidos).
- **Fila offline para comandas.** Lançar item em comanda exige servidor, porque o
  estoque baixa no lançamento.

---

## Licença

Projeto de uso privado, publicado como portfólio. Sinta-se à vontade para estudar o
código; para reutilizar em produção, abra uma issue.

## Autor

**Yan Almeida** — [GitHub](https://github.com/<usuario>)
