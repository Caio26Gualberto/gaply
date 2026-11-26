---
paths:
  - "**/pages/home/**"
  - "**/pages/jogador/**"
  - "**/pages/ao-vivo/**"
  - "**/layout/site-shell.tsx"
  - "**/layout/site-routes.ts"
  - "**/components/app-riot-id-search/**"
  - "**/components/app-champion-icon/**"
---

# Decisões — Site público (home, perfil, detalhe da partida, ao vivo)

Ver `../api/.claude/rules/api-riot.md` antes de ligar qualquer tela daqui na API: o orçamento de chamadas à Riot é o que explica metade das decisões abaixo.

O desenho das quatro telas foi escolhido pelo dono em 2026-11-26, comparando opções num canvas (Artifact "Gaply — Home: direções visuais"): direção visual **A — Arena**, **Perfil 2**, **Detalhe 2** e **Ao vivo 2**. Mudar o desenho é decisão do dono, não do agente.

## Identidade: Arena

Escuro como padrão (o claro existe e tem os mesmos tokens), fundo azul-noite, destaque ciano, dourado para o que é especial (ao vivo, multikill, maestria), cantos retos (`--radius` pequeno), logotipo com canto cortado (`clip-corner`), grade de fundo no topo das páginas (`bg-grid`). Títulos em **Chakra Petch** (`font-display`), texto em **Inter**, as duas auto-hospedadas pelo fontsource.

Cores que significam coisas diferentes têm tokens diferentes, mesmo quando o valor é igual hoje:

- `win`/`loss` = **resultado** (vitória azul, derrota laranja). Azul e laranja, não verde e vermelho: daltônicos distinguem.
- `team-blue`/`team-red` = **lado** do mapa. Quando o time azul perde, "Derrota" sai em `loss`, não em `team-blue`.
- `tier-*` = cor de cada elo, mapeada em `pages/jogador/lol-format.ts` (`tierTextClass`, `tierBorderClass`).
- `highlight` = dourado.

## Rotas públicas ficam fora do `nav-config` de menu

`/`, `/jogador/:region/:gameName/:tagLine` e `/jogador/:region/:gameName/:tagLine/ao-vivo` vivem em `publicRoutes` (no `nav-config.tsx`), montadas dentro do `SiteShell` e **fora** do `RequireAuth`. O site público não tem menu lateral, então não existe item de menu para divergir da rota. Os caminhos são construídos só por `playerPath`/`liveGamePath` de `layout/site-routes.ts`.

O Riot ID vai na URL em dois segmentos (`nome`/`tag`) com `encodeURIComponent`: o nome pode ter espaço e caracteres não latinos. A região vai como código curto minúsculo (`br`, `euw`…), validado por `isRegion`.

O painel do esqueleto (dashboard, itens, perfil da conta) saiu de `/` para `/painel` (`adminHomePath`). O gate de `Admin.Access` continua valendo **só para o painel**.

## O `SiteShell` tem idioma e tema no cabeçalho

O `user-menu` continua sendo o dono do controle de conta **dentro do painel**. O site público não tem conta logada, então o seletor de idioma e o botão de tema ficam no cabeçalho do `SiteShell`. O botão "Entrar" do desenho **não** foi colocado: hoje o login só aceita a conta de administração e recusaria o jogador. Entra quando a conta do jogador existir.

## Busca por Riot ID

`AppRiotIdSearch` é o único campo de busca (cabeçalho e home). Valida `nome#tag` no cliente (nome de 3 a 16, tag de 2 a 5) e mostra o erro abaixo, sem request. O servidor padrão é BR; dentro de uma página de jogador, a busca do cabeçalho começa no servidor daquele jogador.

As **buscas recentes** ficam no `localStorage` (`gaply-recent-searches`, até 8), por navegador. É conveniência, não dado: não vai para a API.

## Perfil (opção 2)

Cabeçalho largo com o elo de Solo/Duo e Flex ao lado do nome; abas **Partidas / Campeões / Maestria**; selo **Ao vivo** com relógio na barra das abas, que leva à página ao vivo. Campeões e Maestria só buscam quando a aba é aberta.

O histórico é paginado com **"Carregar mais"**, não com `AppPagination`: a API da Riot só oferece "a partir da partida N", sem total, e cada partida da página custa uma chamada (ver `api-riot.md`, Decisão 2). `matchPageSize = 10`. O filtro por fila (Todas, Solo/Duo, Flex, ARAM, Normal) volta ao início da lista, como qualquer filtro.

O resumo do topo (últimas 20, KDA médio, posição) vem de um endpoint próprio (`getRecentSummary`), não das partidas carregadas na tela: a página tem 10, o resumo fala de 20.

## Detalhe da partida (opção 2): duelo por rota

Abre **expandido dentro do histórico**, uma partida por vez, sem rota própria. Abas **Placar / Timeline**.

- **Placar**: comparação dos times (abates, ouro, torres, dragões, barões) e cinco linhas espelhadas, uma por rota. No meio, a **diferença de ouro no fim da partida**, que sai do detalhe da partida. **Não** usar ouro aos 15 minutos: isso só existe na timeline e obrigaria a buscá-la sempre.
- **Timeline** só é buscada quando a aba é aberta (`api-riot.md`, Decisão 3): gráfico de vantagem de ouro e lista de objetivos.

O detalhe não faz chamada nova: a partida que veio na lista já tem os 10 jogadores.

## Ao vivo (opção 2): duelo por rota

Página própria. No topo, banimentos dos dois times e, no centro, tempo de jogo (relógio por `usePolling` de 1s), fila e o botão Atualizar. Abaixo, as cinco rotas espelhadas, com o elo de cada jogador.

A partida ao vivo da Riot **não informa a posição**: a rota é estimada pelo backend (campeão e feitiços; Golpear = selva) e chega como `inferredPosition`. A tela avisa isso no rodapé. Mostrar o elo dos 10 custa 11 chamadas à Riot: é o motivo de essa tela ser a primeira candidata a cache.

## Mock

Cada página tem `services/mocks.ts`, chamado pelo service com um atraso artificial (`respond`). Os tipos (`*Dto`) no service são o contrato que a API vai ter que devolver. Ao ligar um endpoint, a função do service passa a usar o `base-service` e a função do mock correspondente morre; quando o último sair, o `mocks.ts` morre.

Imagens de campeão, item, feitiço e runa ainda são placeholders (`AppChampionIcon` com as iniciais, quadrados vazios em `item-slots.tsx`). Elas virão do Data Dragon.

## Roteiro de verificação

1. `/` sem sessão → home pública, sem redirecionar para o login.
2. Buscar `Kaito` (sem tag) → "Use o formato Nome#TAG…" abaixo do campo, sem navegar.
3. Buscar `Kaito#BR1` → `/jogador/br/Kaito/BR1`; ao voltar à home, aparece em "Buscas recentes"; o X remove.
4. Perfil → cartões de Solo/Duo e Flex, resumo de 20, 10 partidas e "Carregar mais"; clicar traz as restantes e o botão some.
5. Filtro ARAM → só ARAM, lista recomeça.
6. Expandir uma partida → Placar com 5 duelos; a linha do jogador destacada; Timeline mostra o carregamento e depois o gráfico.
7. Selo "Ao vivo" → página ao vivo com relógio andando; "Voltar ao perfil" volta.
8. Repetir em en-US e no tema claro (botões do cabeçalho).
