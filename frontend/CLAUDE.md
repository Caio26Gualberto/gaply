# CLAUDE.md — Frontend (web)

## Sobre este projeto

**Gaply** é uma plataforma de estatísticas de League of Legends construída sobre a API da Riot: busca de jogador por Riot ID, perfil com ranque, histórico de partidas e partida ao vivo. Este frontend é o site que o jogador usa; ele nunca fala com a API da Riot, só com a API do projeto. A única exceção são as **imagens estáticas do Data Dragon** (CDN pública da Riot, sem chave): ver `.claude/rules/site-publico.md`.

**Para quem:** jogadores (cliente final), não equipe interna. O núcleo é público e funciona sem login; a conta é opcional e serve para extras. Por isso não existe `pages/equipe`.

**O que não é:** não cobre outros jogos da Riot (TFT, Valorant, LoR, Wild Rift), não tem tier list nem builds agregadas, não é app de overlay no jogo e não tem recurso pago.

**Fase atual:** as quatro telas públicas (home com busca, perfil com histórico, detalhe da partida e partida ao vivo) existem com dados de **mock**, no visual escolhido pelo dono (direção "Arena"). Cada mock sai quando o endpoint da API correspondente for ligado. A moldura de referência do esqueleto (login, perfil da conta, `Items`) continua atrás de login, em `/painel`.

## Como trabalhar neste repositório

Arquitetura e convenções do frontend web. Ao criar ou alterar qualquer feature, siga o padrão canônico descrito aqui. **A feature de referência é `pages/items`** (listagem paginada com filtros, ações por permissão) — quando tiver dúvida, copie a estrutura dela. Formulário: `pages/login` e `pages/trocar-senha`.

Este projeto consome a API (`../api` — ver o `CLAUDE.md` de lá). **A interface muda a cada projeto; a arquitetura não.** O que este arquivo descreve é o esqueleto: fronteira HTTP única, envelope, feedback global, permissões por capacidade, `nav-config` como fonte única, listagem paginada no servidor. A lib de UI, a paleta e as telas são do projeto.

As **decisões por tela** vivem em `.claude/rules/`, com front matter `paths:`, e carregam sozinhas quando você toca no código da seção. **Ao planejar antes de abrir arquivo, leia a relevante de propósito.**

| Arquivo | Cobre |
|---|---|
| `.claude/rules/items.md` | a tela de referência: listagem paginada, filtros, ações por capacidade |
| `.claude/rules/conta-e-senha.md` | login, as duas telas de senha, perfil, contas de dev |
| `.claude/rules/site-publico.md` | home, perfil do jogador, detalhe da partida, ao vivo: desenho escolhido, rotas públicas, busca, mocks |

**Rule nova entra nesta tabela no mesmo commit.**

## Stack

Vite · React 19 · TypeScript · shadcn/ui + Tailwind CSS v4. A lib de UI foi escolhida pelo dono na criação do projeto; trocá-la muda `components/`, `theme/` e `layout/`, **não** muda `api/`, `auth/`, `i18n/` nem o desenho das páginas.

| Lib | Uso |
|---|---|
| `tailwindcss` + `@tailwindcss/vite` | Estilo por classes utilitárias; os tokens vivem em `src/theme/global.css` |
| shadcn/ui (`src/components/ui/`) + `radix-ui` | Componentes base copiados para o repositório (botão, input, diálogo, menu, select, tabela, tooltip, popover, sheet) |
| `class-variance-authority`, `clsx`, `tailwind-merge` | Variantes e junção de classes (`cn` em `src/lib/utils.ts`) |
| `react-hook-form` | Formulários e validação inline |
| `sonner` | Toasts (feedback global) |
| `react-day-picker` + `date-fns` | Calendário do `AppDateInput` |
| `axios` | Cliente HTTP |
| `react-router-dom` | Rotas e guardas |
| `i18next` + `react-i18next` | Tradução (pt-BR e en-US) |
| `lucide-react` | Ícones |
| `@fontsource-variable/inter` + `@fontsource/chakra-petch` | Fontes auto-hospedadas (texto e títulos) — **sem CDN externo** (a exceção de CDN é só a imagem do Data Dragon, nunca fonte, script ou CSS) |
| `exceljs` | Exportação da página atual da tabela |

Comandos: `npm run dev` (porta 5173), `npm run build`, `npm run lint` (oxlint), `npm run typecheck`, `npm run preview`.

`VITE_API_BASE_URL` vem do `.env`. **Nunca hardcodar a URL da API.** Sem a variável, o `vite.config.ts` derruba o build e o `client.ts` lança no boot — falhar cedo é melhor que apontar para o lugar errado.

### Componente novo do shadcn

`npx shadcn@latest add <componente>` grava em `src/components/ui/`. O projeto usa **imports relativos, sem alias `@/`**, e o CLI não resolve isso sozinho. Depois de cada `add`:

1. Trocar `from "cn"` por `from "../../lib/utils"` e `from "@/components/ui/x"` por `from "./x"` nos arquivos gerados.
2. Se o CLI tiver instalado o pacote `cn` (ou `next-themes`), remover com `npm uninstall`: não são usados.
3. `npm run typecheck`.

`src/components/ui/` é código de biblioteca: fica fora do lint (`.oxlintrc.json`) e não leva prefixo `App`. Ajuste de produto vai no componente `App*` que o embrulha, não nele.

## Estrutura de pastas

```
src/
  main.tsx                 # providers: Tooltip, Toaster, AppConfirmHost, Router, Auth
  app.tsx                  # rotas + guardas
  notifications-feedback.ts# liga o FeedbackSink da API ao toast
  api/                     # fronteira HTTP — nada fora daqui usa axios
    client.ts              # apiClient + bareClient + interceptor Bearer
    auth-interceptor.ts    # refresh automático em 401
    base-service.ts        # apiGet/apiPost/apiPut/apiPatch/apiDelete: envelope, ApiError, toast
    api-codes.ts           # os Code do envelope (contrato do backend)
    feedback-sink.ts       # porta de saída de feedback
    token-storage.ts       # localStorage: access/refresh/email
    types.ts               # ApiEnvelope, PagedResult, DTOs de sessão, ApiError
    jwt.ts                 # decode do payload do JWT
    data-dragon.ts         # URLs e versão do Data Dragon (imagens do jogo; fetch direto, sem apiClient)
  auth/
    auth-context.ts        # tipos + createContext (sem JSX)
    auth-provider.tsx      # AuthProvider (boot, login, logout, refresh)
    auth-service.ts        # login / logout / me / access
    require-auth.tsx       # guarda de rota (autenticado + senha pendente + permissão)
    roles.ts               # nomes dos papéis de sistema (só para rótulo)
    permissions.ts         # capacidades espelhadas do backend
    can.tsx, use-can.ts    # <Can> e useCan()
    routes.ts              # caminhos das telas fora do shell (sem JSX)
  i18n/
    index.ts               # setup, idiomas, changeLanguage, apiMessage(code, fallback)
    pt-BR/*.json           # um namespace por página + common + api
    en-US/*.json           # os mesmos namespaces, com as mesmas chaves
  lib/
    utils.ts               # cn(): junta classes do Tailwind
  components/
    ui/                    # shadcn/ui: componentes base da lib, sem prefixo
    app-button/            # AppButton + AppIconButton
    app-field/             # AppTextField + AppPasswordField (rótulo, input, erro)
    app-select/            # select com opção de limpar
    app-table/             # tabela com loading/vazio/erro/paginação/exportação
    app-pagination/        # faixa de paginação + page-size.ts
    app-date-input/        # data como string YYYY-MM-DD
    app-dialog/            # formulário em modal
    app-confirm-modal/     # useAppConfirm() + AppConfirmHost
    app-page-header/
    app-stat-card/
    app-status-badge/
    app-riot-id-search/    # busca por Riot ID + servidor + buscas recentes
    app-brand-mark/        # o "G" da marca, com o corte transparente e a cor do tema
    app-champion-icon/     # foto do campeão (Data Dragon) com iniciais de substituto
    app-game-image/        # única <img> de jogo: lazy, com substituto em erro
  layout/
    nav-config.tsx         # FONTE ÚNICA de rota + menu (seções, itens, ícone, permissão, element)
    app-shell.tsx          # header + sidebar + Outlet (painel, atrás de login)
    site-shell.tsx         # cabeçalho + rodapé do site público
    site-routes.ts         # caminhos e construtores das rotas públicas
    nav-menu.tsx           # renderiza nav-config, filtrado por permissão
    user-menu.tsx          # conta: perfil, tema, idioma e sair (rodapé da sidebar)
    use-navbar-collapsed.ts# estado retrátil persistido + atalho [
  pages/
    <secao>/               # uma pasta por área de negócio; cada tela um arquivo
      index.tsx | <tela>.tsx
      components/ hooks/ services/   # locais da tela
      <x>-status.ts        # rótulo/tom/formatação derivados de enum
  theme/
    global.css             # tokens de cor, raio, fonte e base — única fonte de cor
    color-scheme.ts        # claro/escuro/do sistema: store + useColorScheme()
  hooks/                   # hooks globais (use-polling, use-debounced-value, use-data-dragon-version)
```

`auth/` é dividido em `auth-context.ts` (só tipos e `createContext`) e `auth-provider.tsx` (o componente) porque o Fast Refresh só funciona quando um arquivo exporta **apenas** componentes. O mesmo motivo separa `page-size.ts` de `app-pagination.tsx`.

### Onde cada coisa mora

- **Página** é `pages/<secao>/index.tsx` ou `pages/<secao>/<tela>.tsx`, com `components/`, `hooks/` e `services/` **locais** ao lado.
- **Service nunca é promovido.** Um service vive na página dele e fica lá mesmo quando outra página passa a usá-lo — a segunda importa do caminho da primeira. **Não existe `src/services/`.** A exceção é `auth/auth-service.ts`: sessão não pertence a uma página.
- **Componente global** mora em `src/components/` e leva o prefixo `App`: `AppTable`, `AppDialog`. O prefixo é o sinal visual de escopo — **sem prefixo, é local da página**. A exceção é `src/components/ui/`, que é a lib (shadcn/ui) e não o produto.
- **Rótulo, tom e formatação derivados de enum** moram em `pages/<secao>/<x>-status.ts` (`itemStatusLabel`, `itemStatusTone`, `formatDate`), nunca montados na tela. Um `Record<Enum, …>` exaustivo quebra o build quando o backend ganha estado novo — é o teste de compilação que substitui o teste de unidade aqui.
- `layout/` é a moldura da aplicação, não componente reutilizável — por isso fica fora de `components/` e sem prefixo.

## Camada de API

Regra central: **toda comunicação HTTP fica em `src/api/`**. Página nenhuma importa axios — sempre através de um service que usa o `base-service`.

- **Envelope**: toda resposta do backend é `ApiEnvelope<T>` = `{ isSuccess, code, message, data }`, em camelCase.
- **`base-service.ts`** expõe `apiGet/apiPost/apiPut/apiPatch/apiDelete/apiPostForm/apiGetBlob<T>`: faz a chamada, desembrulha o envelope e, em falha, lança `ApiError(code)`. Quem consome nunca vê o envelope.
- **Feedback é global e sai do `base-service`**: **erro toasta sozinho, sucesso é opt-in** (`toastSuccess: true`). Página nenhuma toasta erro de API. `toastError: false` é para falha não acionável (logout, `fetchMe` no boot).
- **Tokens** no `localStorage` (`token-storage.ts`). O access token dura **15 minutos** — o refresh automático não é opcional. O `auth-interceptor` renova em 401 e repete a request original; 401 concorrentes compartilham **uma** renovação. Se o refresh falhar, limpa o storage e dispara `onSessionExpired`.
- `validateStatus: status < 500`: 4xx chega como resposta normal (é o `base-service` que decide pelo envelope), 5xx e erro de rede viram `NETWORK_ERROR`/`UNKNOWN_ERROR`.
- `client.ts` exporta `apiClient` (com interceptors) e `bareClient` (sem o de auth), usado para renovar e repetir sem re-entrar no tratamento de 401.

## Navegação — `nav-config.tsx` é a fonte única

Rota e item de menu **nascem do mesmo lugar**: `layout/nav-config.tsx`. Ele exporta `navSections` (seções com `permission` e itens com `path`, `labelKey`, `icon`, `element`, `permission?`, `subRoutes?`) e `hiddenRoutes` (telas sem menu: detalhe, formulário, perfil).

- `app.tsx` mapeia `navSections` + `hiddenRoutes` em `<Route>`, cada uma em `<RequireAuth permission={item.permission ?? section.permission}>`.
- `nav-menu.tsx` mapeia `navSections`, escondendo o item ou a seção inteira se a pessoa não tem a permissão.

**Nunca adicione uma rota direto no `app.tsx` nem um item direto no `nav-menu`.** As únicas exceções são as telas **fora do shell**: `/login` e `/definir-senha` — não têm moldura, logo não têm menu para divergir da rota. As telas públicas (`publicRoutes`, também no `nav-config.tsx`) são montadas no `SiteShell`, sem `RequireAuth` e sem menu (ver `.claude/rules/site-publico.md`).

**Criação é rota própria, não modal** (`/items/novo`); detalhe/edição vai em `hiddenRoutes`; o item pai declara `subRoutes` para o menu continuar marcado.

### Item ativo: casamento exato, e `subRoutes` para o que o item possui

🔴 **O item ativo é resolvido uma vez para o menu inteiro** (`resolveActivePath`), primeiro por `path` exato (`matchPath` com `end: true`), só depois pelos padrões de `subRoutes`. `pathname.startsWith(item.path)` marcaria `/items` e `/items/arquivados` ao mesmo tempo; `subRoutes: ['/items/:id']` sozinho casaria `/items/novo` com `id = 'novo'`. Literal vence dinâmico — a mesma precedência do react-router.

## Listagem: paginação e filtros

**Toda listagem nasce paginada** — não existe tela que baixa a coleção inteira e fatia no cliente.

- `PagedResult<T>` em `src/api/types.ts` espelha o `PagedResultDto<T>` da API. `emptyPage<T>(pageSize)` dá o estado inicial e de erro sem `null` espalhado.
- **`AppPagination` é o único paginador**; a tela **não o usa direto** — passa `pagination={{ page, totalPages, totalCount, pageSize, onChange, onPageSizeChange }}` para o `AppTable`. Tamanhos e padrão vivem em `app-pagination/page-size.ts` (`defaultPageSize = 10`). ⚠️ O `MaxPageSize` do backend é 100.
- O estado de página/filtros mora num **hook local da página** (`pages/<secao>/hooks/use-<algo>-page.ts`) que devolve `{ items, page, pageSize, totalPages, totalCount, loading, ...filtros, setPage, change<Filtro>, changePageSize }`. Referência: `pages/items/hooks/use-items-page.ts`.
- **Toda mudança de filtro — e de tamanho de página — reseta a página para 1.** É por isso que os setters são `changeX` e não `setX`.
- Busca textual passa por `useDebouncedValue` de `src/hooks/use-debounced-value.ts` (350ms). É o único debounce do projeto; não criar outro.
- Filtragem é **sempre no servidor**, via query string. Filtrar no cliente sobre uma página é mentira: esconde linhas da página atual e ignora o resto da coleção.
- Ação que muda a lista (arquivar, excluir) chama o service, e o hook **refetcha** (`refresh` por versão) — nunca edita o array local para "parecer" atualizado.

### Data: `AppDateInput`

Embrulha o `Calendar` do shadcn num `Popover`. O input nativo `type="date"` **não é aceito**. A API do componente é **string, não `Date`**: `value`/`onChange` trafegam `YYYY-MM-DD`, exatamente o que a query string da API espera. Vazio é `''`, não `null`. O locale do calendário segue o idioma ativo do i18n.

## Atualização periódica: `usePolling`

`src/hooks/use-polling.ts` é o **único** mecanismo de atualização periódica: `usePolling(tick, intervalMs)`. Pausa quando `document.hidden` e dispara um tick ao voltar. `intervalMs <= 0` desliga — é o "poll ligado por dado" (`usePolling(refresh, running ? 5000 : 0)`).

🔴 **O poll usa `refresh()`, nunca `reload()`.** Hook de dados que precisa dos dois expõe os dois: `reload` liga o `loading`, `refresh` busca em silêncio. Poll com `reload` faz a tela piscar.

Evento de tempo real (quando o projeto tiver) **só sinaliza**: dispara `refresh()`; o payload nunca vira dado da tela.

## Layout

`layout/app-shell.tsx` monta três regiões, e cada uma tem dono: **header** (burger no mobile; o que for global do produto entra aqui), **sidebar** (marca, `nav-menu`, `user-menu`), **`user-menu.tsx` é o único dono do controle de conta** — perfil, tema, idioma e "Sair" moram lá. Não recriar em outro lugar.

Sidebar retrátil: desktop colapsa para 72px (`railMode`), persistido em `localStorage` fora do `TokenStorage` (preferência de layout não se perde no logout), atalho `[`; no mobile a sidebar abre num `Sheet` pelo burger e fecha ao navegar. No rail o `Tooltip` é a única fonte do rótulo — dispara em `hover` **e** `focus`.

## Perfis e acesso

`POST /api/auth/login` é o mesmo para qualquer usuário — não existe login "de painel". O que decide se a pessoa entra é a **capacidade** `Admin.Access` em `effectivePermissions`, conferida pelo `AuthProvider` depois de `fetchMyAccess()`; um `User` comum recebe `ACCESS_DENIED_ROLE` e é deslogado. Não há gate por nome de papel: papéis são dinâmicos e o frontend não deve conhecê-los. ⚠️ Esse gate veio do esqueleto de painel e **não serve ao Gaply**, onde o jogador comum precisa conseguir entrar: ele sai quando a home pública e a conta do jogador forem construídas (ver "Armadilhas conhecidas").

🔴 **O gate do front é UX, não segurança.** Quem protege dado são as policies de cada endpoint. Ao ligar cada tela nova, confira se o endpoint correspondente está protegido.

### Permissões

Telas e rotas **não checam papel** — checam **capacidade**. O mapa vive em `auth/permissions.ts`, com a **mesma string** do backend:

- Em componente: `const can = useCan(); can(Permissions.itemsEdit)`.
- Em rota: o campo `permission` do `NavLeaf`.
- Envolvendo JSX: `<Can permission={...} fallback={...}>`.

🔴 **Toda funcionalidade nova prevê a sua permissão, e o front sempre a verifica**: capacidade em `permissions.ts` (criada nos dois lados se não existir), `permission` de folha no `nav-config` (sem ele a tela herda a da seção e um papel sem acesso ao endpoint vê o menu e toma 403), `can()` em cada ação.

🔴 **Cada ação verifica a sua própria capacidade, nunca uma só para a coluna inteira.** CRUD tem `View`/`Create`/`Edit`/`Delete` separados no backend, e o front honra os quatro: `<Can permission={xCreate}>` no botão do header, `can(xEdit)` no lápis, `can(xDelete)` na lixeira. Referência: `pages/items/index.tsx`.

**Ação isolada fica desabilitada com `Tooltip`, não escondida** — a pessoa precisa saber que a ação existe. Aba ou painel inteiro sem nenhuma permissão não renderiza, e o hook recebe `enabled` para não disparar a request.

## i18n

Dois idiomas: **pt-BR** (padrão e fallback) e **en-US**. Nada de string solta.

- **Nenhuma string de UI é hardcoded.** `grep` por acentuação em `src/` fora de `src/i18n/` (exceto `api/client.ts`) deve voltar vazio.
- Um namespace JSON **por página**, mais `common.json` (ações, validações, layout) e `api.json`, **em cada idioma**. 🔴 **Chave nova entra nos dois idiomas no mesmo commit**, com o mesmo caminho; chave só em pt-BR aparece em português para quem escolheu inglês.
- **Qual idioma abre:** o escolhido antes (`localStorage`, chave `app-language`) → o idioma do navegador, se for um dos dois → pt-BR. A troca é no `user-menu` e passa por `changeLanguage` de `i18n/index.ts`, que também atualiza o `lang` do `<html>`. Idioma novo = pasta nova em `src/i18n/`, entrada em `languages` e `resources`, rótulo em `common:language` e locale em `app-date-input`.
- **Data e número seguem o idioma ativo:** `toLocaleDateString(currentLanguage(), …)`, nunca `'pt-BR'` fixo.
- **O `code` do envelope é a chave de tradução.** A cadeia é: code conhecido → traduzido; desconhecido → `message` do backend; vazia → `UNKNOWN_ERROR`.
- `api-codes.ts` tem as constantes; `api.json` de cada idioma tem o texto. **Code de mutação** (que toasta) entra nos três; code de leitura que nunca aparece não entra.
- Rótulo derivado de valor técnico do backend usa `defaultValue` com o próprio valor técnico — chave nova aparece legível em vez de sumir.

## UI e tema

### Cores

🔴 **Nenhuma cor é escrita fora de `src/theme/global.css`.** Um hexadecimal em página ou componente é bug de revisão, e uma cor da paleta crua do Tailwind (`bg-red-500`, `text-blue-600`) também. `grep` por `#` + hex fora de `src/theme/` deve voltar vazio.

Os tokens são variáveis CSS com valor claro (`:root`) e escuro (`.dark`), expostas ao Tailwind no bloco `@theme inline`. Consome-se pela classe semântica: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `bg-primary`, `text-primary`, `bg-secondary`, `text-destructive`, `text-success`, `text-warning`, `text-info`, `border-border`. Fundo suave de um tom: `bg-success/15`. Token novo entra em `:root`, em `.dark` e no `@theme inline`.

O degradê de marca (`bg-brand-gradient`, e `bg-brand-rail` no trilho do item ativo) é **um elemento só, repetido** (marca, avatar, card em destaque). Não espalhar: funciona porque é raro.

### Tipografia e tema

Duas fontes, importadas uma vez no `main.tsx`, auto-hospedadas: **Inter** (`font-sans`, texto) e **Chakra Petch** (`font-display`, títulos, rótulos em caixa alta e números de destaque). A escala de títulos está na camada base do `global.css` (`h1` a `h4`, já em `font-display`). Tabela usa `tabular-nums`.

Tema claro, escuro (padrão) ou do sistema, guardado em `localStorage` (`app-color-scheme`) por `theme/color-scheme.ts`; a classe `dark` no `<html>` é o que troca os tokens. 🔴 O script que aplica o tema **antes do primeiro paint** vive no `<head>` do `index.html` e lê a mesma chave. Mexeu na chave ou no padrão? Mude lá também, senão a página pisca. O mesmo bloco aplica o `lang` do idioma escolhido.

### Componentes

- **Cursor de botão é global.** O Tailwind v4 deixou de pôr `cursor: pointer` em `<button>`; a camada base do `global.css` devolve isso para todo `button` habilitado e todo `[role='button']`. Não repetir `cursor-pointer` em tela.
- **Botão é sempre `AppButton`** (`intent`: `primary` | `secondary` | `danger` | `neutral` | `ghost`), nunca o `Button` de `components/ui` direto numa página. Só ícone: `AppIconButton` (exige `label`). O `type` padrão é `button`; submit é explícito.
- Confirmação destrutiva sempre via `useAppConfirm()` — recebe `onConfirm`, **não devolve booleano**. Quem desenha o diálogo é o `AppConfirmHost`, montado uma vez no `main.tsx`.
- Tabela sempre via `AppTable`; paginação e data sempre via `AppTable`/`AppDateInput`; select via `AppSelect`.
- Feedback sempre via a camada de API. Não chamar `toast` de uma página para erro de request.
- **Campo de formulário** = `AppTextField`/`AppPasswordField` + `react-hook-form`: `error={errors.x?.message}` e `{...form.register('x', { validate })}`, com a regra escrita ali e a mensagem vinda do i18n. O `<form>` leva `noValidate`: quem valida é o hook, não o navegador.
- **Formulário em modal** = `AppDialog` + `react-hook-form`: `onSubmit={() => void form.handleSubmit(handle)()}`. Para resetar ao trocar o item editado, `key` no componente — nunca `useEffect` + `form.reset`.
- Layout é HTML + classes do Tailwind (`flex`, `grid`, `gap-*`). `Card`, `Input` e os outros de `components/ui` podem ser usados direto na página; os que têm versão `App*` (botão, tabela, select, campo, data, diálogo) não.

## Fluxo canônico de feature

```
página → hook (estado local) → service da página → base-service → axios
→ ApiEnvelope → DTO desembrulhado | ApiError + toast global
```

A página **não trata o erro**: o toast já saiu do `base-service`; o hook só devolve `false` ou estado vazio. Estado que **atravessa páginas** (sessão) vive em Context; estado de uma tela fica em `useState` dentro do hook dela. Não há biblioteca de cache de dados — cada hook busca o que precisa, com guarda `cancelled` no `useEffect`.

### Checklist: nova página

1. Pasta `src/pages/<secao>/` com `index.tsx` (ou `<tela>.tsx`).
2. `services/<secao>-service.ts` usando o `base-service`, com os DTOs tipados.
3. `hooks/use-<algo>-page.ts` com o estado local (paginação, filtros, loading, ações).
4. `components/` para o que for só daquela tela; se for global, `src/components/` **com prefixo `App`**.
5. Namespace `<secao>.json` em `src/i18n/pt-BR/` **e** `src/i18n/en-US/`, com registro no `i18n/index.ts`; codes novos em `api-codes.ts` + `api.json` dos dois idiomas.
6. Capacidade em `auth/permissions.ts` espelhando o backend.
7. Rota **e** item de menu no `layout/nav-config.tsx`, com ícone e `permission` de folha; detalhe/formulário em `hiddenRoutes` + `subRoutes`.

### O que atualizar depois de codar

- Decisão de tela não óbvia → rule da seção (`# Decisões — X`); rule nova → tabela no topo.
- Code novo → `api-codes.ts` + `api.json` dos dois idiomas. Chave de UI nova → os dois idiomas.
- Permissão nova → `permissions.ts` **e** o backend, mesma string.
- Armadilha resolvida fica ~~tachada~~; divergência doc↔código se registra, não se apaga.

## Convenções gerais

- Arquivos e pastas em `kebab-case`; componentes em `PascalCase`; hooks `useX`; DTOs `PascalCase` com sufixo `Dto`.
- **Não escrever comentários no código**, nem JSDoc. O que precisa de explicação vem para este documento ou para a rule da seção.
- Strings de UI **sempre** no i18n; cores **sempre** em `theme/global.css`; botões **sempre** `AppButton`.
- `.env` não vai para o Git (só `.env.example`).
- Imports relativos, sem alias `@/`. Duas páginas com o mesmo nome de export se resolvem com alias no import, não renomeando.
- Mock é andaime descartável: ao ligar o endpoint real, o `mocks.ts` morre.

## Como o agente trabalha aqui

### Antes de escrever código

1. Ler "Sobre este projeto", este arquivo e a rule da seção. Tela ligada a backend: ler também a rule irmã em `../api/.claude/rules/` — a regra é do backend, a tela só reflete.
2. Confirmar que o endpoint existe e está protegido; se a task pede dado que a API não devolve, a mudança começa lá.
3. Escolher a referência: lista → `pages/items`; formulário → `pages/login` e `pages/trocar-senha`; form em modal → `AppDialog`.

### Durante

- Copiar a estrutura da referência. Nada de arquitetura paralela (segundo cliente HTTP, segundo paginador, segundo toast).
- Cada ação com a sua capacidade; cada filtro resetando a página; cada string no i18n; cada cor no tema.
- Não editar array local para simular resultado — refetch.

### Depois

- `npm run lint`, `npm run typecheck`, `npm run build`; greps de acentuação e de hex.
- Verificação manual contra a API local, nos dois idiomas e nos dois temas. O seed cria a conta `Admin` (ver `.claude/rules/conta-e-senha.md`).
- Atualizar doc no mesmo commit.

### Hierarquia de regras

1. Rule da seção (`.claude/rules/*.md`).
2. Este `CLAUDE.md`.
3. `CLAUDE.md` da API (contrato: codes, permissões, paginação).
4. Convenção da lib.

## Armadilhas conhecidas

- **O gate de papel não é controle de acesso** — é enfeite se o endpoint não estiver protegido.
- ~~**O site inteiro ainda está atrás de login e de `Admin.Access`.**~~ As telas públicas saíram do `RequireAuth` (2026-11-26). **O gate de `Admin.Access` no `AuthProvider` continua**, agora só protegendo o painel em `/painel`: o login ainda recusa o jogador comum. Ele sai quando a conta do jogador for construída, e só então o botão "Entrar" entra no cabeçalho do site.
- ~~**Marca provisória.**~~ Paleta e fontes da direção Arena escolhidas pelo dono (2026-11-26). ~~O `favicon.svg` e o "G" da sidebar do painel ainda são do esqueleto.~~ Trocados pela marca do dono em 2026-11-27 (ver "Marca" em `.claude/rules/site-publico.md`).
- ~~**`og:image` relativo.**~~ Trocado pelo endereço completo `https://gaply.online/og-image.png` (com `og:url`) em 2026-11-27, quando o domínio entrou no ar. Se o domínio mudar, as duas tags do `index.html` mudam junto.
- ~~**Dados de mock nas telas públicas.**~~ Resolvido em 2026-11-26: home, perfil, detalhe e ao vivo vêm da API, e não existe mais nenhum `mocks.ts`.
- **`public/riot.txt` não se apaga.** É a verificação de que `gaply.online` pertence ao dono, pedida pela Riot na aplicação da chave de produção (2026-11-27). Contém só o código, sem quebra de linha no final, e precisa responder em `https://gaply.online/riot.txt`.
- **`sed -i` e o Vite no Windows.** Editar um arquivo com `sed -i` (que troca o arquivo em vez de reescrevê-lo) faz o observador do Vite perder o arquivo: a tela continua com o código antigo até reiniciar o `npm run dev`.
- **Várias edições seguidas no mesmo arquivo com o Vite aberto** (2026-11-27): o Vite pode pegar um estado do meio (uso de um nome antes do import) e continuar servindo essa versão depois que o arquivo fica certo. A tela fica em branco com `ReferenceError` no log do Vite. A correção é reiniciar o `npm run dev`. Para conferir, compare os `import` que `curl http://localhost:5173/src/<arquivo>` devolve com o arquivo em disco. No Windows, parar o terminal do `npm run dev` pode deixar o `node` vivo segurando a porta 5173; nesse caso, encerre o processo antes de subir de novo.
- **Access token de 15 minutos.** Qualquer coisa que contorne o `auth-interceptor` derruba o usuário no meio do trabalho.
- Não existe revogação imediata de sessão: desligar um usuário no backend **não** derruba o access token dele por até 15 minutos.
- O CORS da API vem de `Cors:AllowedOrigins` (em dev libera só `http://localhost:5173`). Se o Vite subir em outra porta, toda request falha por CORS — a correção é acrescentar a origem lá.
- `useAppConfirm` recebe `onConfirm` e devolve `void` — `if (await confirm(...))` nunca entra.
- Botão dentro de linha com `onRowClick` precisa de `event.stopPropagation()`.

## Como este arquivo evolui

Convenção que vale para qualquer tela fica aqui; regra de uma tela deste produto fica na rule dela. Se apagar este projeto e a frase continuar verdadeira, é convenção.
