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

Escuro como padrão (o claro existe e tem os mesmos tokens), fundo azul-noite, destaque ciano, dourado para o que é especial (multikill, maestria), vermelho (`--live`) só para o "ao vivo": o selo do perfil e o da página ao vivo têm uma bolinha que pulsa e solta um anel (`live-dot` no `global.css`, parada com `prefers-reduced-motion`), pedido do dono em 2026-11-26, cantos retos (`--radius` pequeno), logotipo com canto cortado (`clip-corner`), grade de fundo no topo das páginas (`bg-grid`). Barras de rolagem finas em todo o site, na cor `--input` com fundo transparente, e ciano ao passar o mouse onde o navegador permite (`@layer base` do `global.css`, pedido do dono em 2026-11-27). Títulos em **Chakra Petch** (`font-display`), texto em **Inter**, as duas auto-hospedadas pelo fontsource.

### Marca

O dono desenhou a marca em 2026-11-27: um "G" anguloso com um corte no canto de cima (`gap.svg`) e um banner com o G e "GAPLY" (`banner gap.svg`). O encaixe seguiu a recomendação aceita pelo dono, entre os lugares comparados em https://claude.ai/artifact/PjvP71vnNxfkvKDh8yv59E:

- **No site, o G vira `AppBrandMark`.** Ele aparece no cabeçalho do `SiteShell`, ao lado de "GAPLY" em Chakra Petch, e na sidebar do painel.
  - No arquivo original, o corte é uma peça pintada de `#0D1119`. No tema claro, isso vira uma cunha escura. No componente, o corte é uma máscara: transparente de verdade.
  - A cor vem do tema (`text-primary`), e não do `#36D0EB` do arquivo, que é quase o ciano do tema escuro, mas não igual.
  - O "GAPLY" do banner, em Arial, não é usado no site: os títulos do site são Chakra Petch.
- **Ícone da aba** (`public/favicon.svg`): o mesmo G, com corte transparente. Usa o ciano escuro do tema claro e troca para o ciano do tema escuro quando o sistema está escuro (`prefers-color-scheme` dentro do SVG).
- **Prévia de link** (`public/og-image.png`, 1200×630): o banner original, sem ajuste, sobre o fundo e a grade do site, com "Estatísticas de League of Legends" embaixo. A prévia é sempre escura, então o banner funciona como foi desenhado. A imagem foi gerada com o Edge sem janela, a partir de um HTML. Para refazer: `msedge --headless=new --window-size=1200,630 --screenshot=og-image.png <html>`. As tags `og:*` e `twitter:card` estão no `index.html`.
- **O G no topo da home** ficou de fora; era opcional na comparação.

Cores que significam coisas diferentes têm tokens diferentes, mesmo quando o valor é igual hoje:

- `win`/`loss` = **resultado** (vitória azul, derrota laranja). Azul e laranja, não verde e vermelho: daltônicos distinguem.
- `team-blue`/`team-red` = **lado** do mapa. Quando o time azul perde, "Derrota" sai em `loss`, não em `team-blue`.
- `tier-*` = cor de cada elo, mapeada em `pages/jogador/lol-format.ts` (`tierTextClass`, `tierBorderClass`).
- `highlight` = dourado.

## Rotas públicas ficam fora do `nav-config` de menu

`/`, `/player/:region/:riotId`, `/player/:region/:riotId/live`, `/ranking` / `/ranking/:region` e `/status` / `/status/:region` vivem em `publicRoutes` (no `nav-config.tsx`), montadas dentro do `SiteShell` e **fora** do `RequireAuth`. O site público não tem menu lateral, então não existe item de menu para divergir da rota. Os caminhos são construídos só por `playerPath`/`liveGamePath` de `layout/site-routes.ts`.

O Riot ID vai na URL num segmento só, `Nome-TAG` (ex.: `/player/br/Symbolic-Deat`), com `encodeURIComponent`: o nome pode ter espaço e caracteres não latinos. A leitura separa no **último** hífen (`parsePlayerSlug`), porque a tag da Riot só tem letras e números. O formato em inglês, com uma barra a menos, foi pedido pelo dono em 2026-11-27, entre `/player/…`, `/br/…` e `/p/…`. A região vai como código curto minúsculo (`br`, `euw`…), validado por `isRegion`.

Os links antigos (`/jogador/:region/:nome/:tag` e `…/ao-vivo`) redirecionam para os novos (`LegacyPlayerRedirect`), para não quebrar link compartilhado. As buscas recentes guardam servidor, nome e tag, não a URL, então não precisaram migrar.

O painel do esqueleto (dashboard, itens, perfil da conta) saiu de `/` para `/painel` (`adminHomePath`). O gate de `Admin.Access` continua valendo **só para o painel**.

## O `SiteShell` tem idioma e tema no cabeçalho

O `user-menu` continua sendo o dono do controle de conta **dentro do painel**. O site público não tem conta logada, então o seletor de idioma e o botão de tema ficam no cabeçalho do `SiteShell`. O botão "Entrar" do desenho **não** foi colocado: hoje o login só aceita a conta de administração e recusaria o jogador. Entra quando a conta do jogador existir.

## Busca por Riot ID

`AppRiotIdSearch` é o único campo de busca (cabeçalho e home). Valida `nome#tag` no cliente (nome de 3 a 16, tag de 2 a 5) e mostra o erro abaixo, sem request. O servidor padrão é BR; dentro de uma página de jogador, a busca do cabeçalho começa no servidor daquele jogador.

As **buscas recentes** ficam no `localStorage` (`gaply-recent-searches`, até 8), por navegador. É conveniência, não dado: não vai para a API.

## Perfil (opção 2)

Cabeçalho largo com o elo de Solo/Duo e Flex ao lado do nome; abas **Partidas / Campeões / Maestria / Jogou junto / Elo**; selo **Ao vivo** com relógio na barra das abas, que leva à página ao vivo.

**As abas trocam só o painel de cima, não a página** (decisão do dono, 2026-11-26). O histórico de partidas fica sempre embaixo, igual em todas as abas; o que muda é o bloco acima dele: Partidas mostra o resumo (últimas 20, KDA médio, posição), Campeões mostra os campeões das últimas 20 em cartões, Maestria mostra as maestrias em lista compacta e Jogou junto mostra as duplas. A troca é um **cubo girando para cima** (pedido do dono): a face atual sobe e gira para trás, a próxima vem de baixo, com perspectiva e escurecendo nas bordas, em 600ms. É o `CubeSwitcher` (`components/cube-switcher.tsx`) com as animações `cube-face-out`/`cube-face-in` do `global.css`. A face que sai continua montada até a animação acabar (`onAnimationEnd`), então ela não pisca nem refaz a busca no meio do giro. Cada painel tem um **esqueleto no formato do próprio conteúdo** (`panel-skeleton.tsx`): se os dados não chegaram quando o giro termina, a face nova fica no esqueleto até carregar. Com `prefers-reduced-motion` não há giro: a troca é direta. O painel reserva a altura do resumo para o histórico não pular. Painel novo nessa área tem que caber nessa altura: dado grande vira página própria, não aba. A exceção é a aba Elo, mais alta por causa do gráfico, que o dono escolheu como aba em 2026-11-28. Campeões, Maestria e Elo só buscam quando a aba é aberta.

O histórico é paginado com **"Carregar mais"**, não com `AppPagination`: a API da Riot só oferece "a partir da partida N", sem total, e cada partida da página custa uma chamada (ver `api-riot.md`, Decisão 2). `matchPageSize = 10`. O filtro por fila (Todas, Solo/Duo, Flex, ARAM, Normal) volta ao início da lista, como qualquer filtro.

O resumo do topo (últimas 20, KDA médio, posição) vem de um endpoint próprio (`getRecentSummary`), não das partidas carregadas na tela: a página tem 10, o resumo fala de 20.

Cada uma das últimas 20 é a foto do campeão com uma barra fina embaixo na cor do resultado (`win`/`loss`), da mais recente à mais antiga. Passar o mouse mostra campeão, resultado e KDA daquela partida. É a opção A, escolhida pelo dono em 2026-11-27 entre quatro (https://claude.ai/artifact/VPowSsE7e2u8P7DRL1vvoa); as descartadas eram moldura colorida, triângulo no canto e fotos sobre a faixa antiga.

**Elo** (`components/rank-history-panel.tsx` e `rank-chart.tsx`): o histórico de elo vem das fotos que a API grava a cada busca de elo (`getRankHistory`, `/rank-history`; ver `api-riot.md`). É a opção C, escolhida pelo dono em 2026-11-28 entre três versões do perfil inteiro (https://claude.ai/artifact/EtYnaCeEewidnoEuinwZxF). As descartadas eram a linha dentro das cartas de elo do topo e uma coluna lateral fixa, no estilo do deeplol.
- **Linha reta entre as fotos, não em degraus** (pedido do dono). Um ponto por foto, o último preenchido.
- **A linha muda de cor no tier** (opção C, escolhida pelo dono em 2026-11-28 entre três: https://claude.ai/artifact/GJD4seUicqDoHNxvxn5s2b). A linha, os pontos e a área embaixo usam a cor do tier em cada trecho, por um degradê vertical com paradas secas nas divisas. A área some em direção à base e para na divisa de baixo do tier mais baixo que a linha alcança. Só no Mestre, ela para na linha do Mestre, sem o azul do Diamante embaixo, que parecia uma luz (pedido do dono, 2026-11-28). A divisa entre tiers é uma linha cheia na cor do tier de cima. As divisões são tracejadas, com o nome na cor do tier (só os tiers quando a faixa passa de 8 divisões). De Mestre para cima, linhas a cada 100 PDL (400 se passar de 8), na cor do tier de elite mais recente. Antes havia um retângulo roxo atrás do Mestre; o dono achou que ficava "flutuando no nada", e ele saiu. As descartadas eram só a área sob a linha e uma régua de tier no eixo. A posição vertical é `rankValue`: 400 por tier, 100 por divisão, mais o PDL; Mestre, Grão-Mestre e Desafiante dividem a mesma escala de PDL a partir de 2800.
- Troca **Solo/Duo / Flex** (abre em Solo/Duo, ou Flex se só ele tiver foto) e **30 dias / Tudo**. O período "Tudo" é tudo o que a API devolve (até 1 ano), porque a Riot não informa quando a temporada começou.
- Passar o mouse (ou setas do teclado com o gráfico em foco) mostra a data, o elo e a variação desde o ponto anterior, escrita com a data dele ("▲ 21 PDL desde 23/11"). O primeiro ponto diz "início do histórico". A palavra "foto" é só interna: o dono pediu para não usá-la na tela (2026-11-28), porque o jogador não entenderia.
- **A linha se desenha da esquerda para a direita** (pedido do dono): 1,2 s depois de 0,3 s de espera, para não brigar com o giro do cubo. Cada ponto aparece quando a linha passa por ele, e a área embaixo aparece no fim (`rank-line-draw` e `rank-point-in` no `global.css`). Trocar fila ou período desenha de novo. Com `prefers-reduced-motion`, aparece tudo de uma vez.
- Ao lado: **pico**, **variação** no período e **partidas** no período (diferença de vitórias e derrotas entre a primeira e a última foto; some se o contador recomeçar, como na virada de temporada).
- **Sem PDL por partida** (decisão do dono, 2026-11-28): ele só seria exato quando houvesse uma partida entre duas fotos, o que é raro sem consulta frequente.
- Com menos de 2 fotos no período, o gráfico dá lugar a um texto: sem histórico, quando ele começou, ou que o elo não mudou nos últimos 30 dias.

**Jogou junto** (`components/duos-panel.tsx`): quem esteve no **mesmo time** em 2 ou mais das últimas 20 partidas, até 5. Sem ninguém, o painel diz isso.
- **Cartão** (opção A, escolhida pelo dono em 2026-11-27 entre três: https://claude.ai/artifact/HM57JrH1D6Ej7DF6Y7UTWB): o cartão inteiro é o link para o perfil. Tem ícone grande, nome e `#tag` em duas linhas (antes a tag cortava o nome), um quadradinho por partida juntos na cor do resultado (da mais recente à esquerda, como a faixa das últimas 20), o placar e a taxa de vitória em destaque. As descartadas eram um cartão com as duplas de campeões e uma carta vertical com anel de vitórias.
- **Tooltip**: a mesma carta de canto cortado do `PlayerTooltip` (`card-tooltip`), tingida pelo elo. Mostra `nome#tag` completo, os dois elos (Solo/Duo e Flex, uma linha por fila com o rótulo, como a carta de nome do ao vivo; o emblema e a cor da carta são do Solo/Duo, ou do Flex sem Solo/Duo; pedido do dono em 2026-11-27). O elo vem primeiro do que já está guardado; ao abrir a aba, o painel chama `getTeammateRanks` (`/teammates/ranks`) e completa o elo de todas as duplas. Enquanto não chega, ou se a dupla não tem elo, aparecem o nível e a carta em ciano. Depois vêm placar e taxa, e as últimas 5 partidas juntos: o campeão do jogador + o da dupla, resultado e KDA da dupla. Mais que 5 vira "+ N partidas". Os dados vêm de `getTeammates`, que divide a mesma chamada a `/recent` com o resumo e os campeões: abrir a aba não chama a API de novo. É a opção B, escolhida pelo dono em 2026-11-27 entre três (https://claude.ai/artifact/V9HePP3GJ6SGBXvYYJMPtF). O dono quer o perfil sem poluição; as descartadas eram uma faixa dentro do card das últimas 20 e uma coluna ao lado do histórico, no estilo do op.gg.

## Detalhe da partida (opção 2): duelo por rota

Abre **expandido dentro do histórico**, uma partida por vez, sem rota própria, com uma animação simples de entrada (desliza 8px de cima e aparece, 250ms; sem animação com `prefers-reduced-motion`). Abas **Placar / Timeline**.

- **Placar**: comparação dos times (abates, ouro, torres, dragões, barões) e cinco linhas espelhadas, uma por rota. No meio, a **diferença de ouro no fim da partida**, que sai do detalhe da partida. **Não** usar ouro aos 15 minutos: isso só existe na timeline e obrigaria a buscá-la sempre.
- **Timeline** só é buscada quando a aba é aberta (`api-riot.md`, Decisão 3): gráfico de vantagem de ouro e lista de objetivos.

O detalhe não faz chamada nova: a partida que veio na lista já tem os 10 jogadores.

## Ao vivo (opção 2): duelo por rota

Página própria. No topo, banimentos dos dois times e, no centro, tempo de jogo (relógio por `usePolling` de 1s), fila e o botão Atualizar. Abaixo, as cinco rotas espelhadas, com o elo de cada jogador.

A partida ao vivo da Riot **não informa a posição**: a rota é estimada pelo backend (campeão e feitiços; Golpear = selva) e chega como `inferredPosition`. A tela avisa isso no rodapé. **Partida Flex: Flex e Solo/Duo** (decidido pelo dono em 2026-11-26, opção C entre quatro protótipos: https://claude.ai/artifact/NQi6YGSwfY4MNtn2hr4M5J). Na fila 440, um seletor "Flex | Solo/Duo" acima dos times troca o elo de todos de uma vez, começando no Flex. Nas outras filas o seletor não aparece e a linha mostra o Solo/Duo. A carta do nome mostra as duas filas, com o rótulo de cada uma.

Animação da troca: mistura da varredura no card (D) com o contador (E), escolhida entre cinco (https://claude.ai/artifact/HDgZcdWqajt3AQXEZ8jUR2).
- Um reflexo na cor do novo tier atravessa cada lado do card, e a borda acende nessa cor (`queue-sweep`).
- O emblema entra com um pequeno salto (`rank-pop`) e o texto aparece (`rank-fade`).
- Os PDL contam do valor da outra fila até o novo (`CountUp`, 600 ms).
- Tudo em cascata de 70 ms por lado, de cima para baixo.

Com `prefers-reduced-motion`, a troca é direta.

Banimento vazio (`championKey` vazio) aparece como quadrado tracejado com o ícone `Ban` e o texto "Sem banimento" para leitor de tela. A página primeiro acha o jogador (`getPlayerProfile`), depois a partida (`getLiveStatus`), e por último o elo dos 10 (`getLiveRanks`, com skeleton enquanto chega). O selo "Ao vivo" do perfil vem de `getLiveStatus`, chamado a cada visita ao perfil (a API guarda a resposta 2 min).

## Página de item (`/item/:itemId`, opção F)

Escolhida pelo dono em 2026-11-28 entre seis versões da página inteira (https://claude.ai/artifact/RxcRx9FSg7nnvw8uRtVYpA). O dono gostou do item grande no topo (da A) e da carta "de RPG" (da C), e a F junta os dois. As descartadas: A (ficha em duas colunas), B (árvore no centro), C (só carta e seções), D (carta dentro do topo) e E (carta cruzando o topo).

- **Topo** igual ao do perfil, com a faixa com grade, o ícone grande com moldura dourada e canto cortado, o nome, o preço, o valor de venda e as categorias do Data Dragon traduzidas (`item-jogo.json`, `tags.*`; categoria nova aparece com o nome técnico).
- **Carta à esquerda**, fixa ao rolar no desktop: a mesma carta de canto cortado da dica (`card-tooltip`), dourada e sem reflexo. Mostra os atributos, com o número em ciano, e cada efeito com o nome em dourado. Não repete nome nem ícone, que já estão no topo.
- **Seções à direita:**
  - **Montagem:** árvore com o item e as partes em até 3 níveis, cada parte com o preço e com link para a página dela. Embaixo, uma barra mostra de onde vem o preço: cada parte direta mais a receita.
  - **Vira em:** cartões com link.
  - **Onde existe:** só os mapas que o site conhece (Summoner's Rift, ARAM, Arena).
- **Item básico** diz que não é montado a partir de outros. **Item final** diz que não vira nenhum outro.
- **Como se chega:** pelo clique em qualquer item do histórico, do detalhe e do ao vivo (`ItemSlots`). A dica continua no hover, e o item agora recebe foco pelo teclado. Ainda não existe lista de itens nem link "Itens" no cabeçalho.
- **Fora da página:** taxa de vitória, "mais comprado com" e builds, porque são builds agregadas e estão fora do escopo. "Quanto valem os atributos" em ouro também ficou de fora.
- A pasta é `pages/item-jogo` (namespace `item-jogo`) porque `pages/items` é o CRUD de exemplo do esqueleto.

## Dica dos itens

Passar o mouse num item (histórico, detalhe e ao vivo) abre uma carta (`ItemTooltip`, mesmo estilo `card-tooltip` da carta do nome, mas sem o reflexo que atravessa: `no-sheen`, pedido do dono em 2026-11-27) com nome, preço, atributos em ciano e cada efeito com o nome em destaque. Os dados vêm da API (`src/api/game-data.ts` → `/api/game-data/items/{id}`, no idioma do site), buscados no primeiro hover e guardados em memória na sessão. A imagem do item continua vindo direto do Data Dragon. Enquanto carrega, a carta mostra um skeleton. Item vazio (0) não tem dica. Só funciona com o mouse; teclado não tem foco nos itens.

## Buscas recentes

As buscas recentes (`localStorage`, `gaply-recent-searches`, até 8) guardam, além de servidor, nome e tag, os `details` do jogador: ícone, nível e elo de Solo/Duo. A home mostra esses dados no mesmo formato das sugestões da busca.
- **Ao abrir um perfil:** a página do jogador atualiza a entrada com os dados que carregou (`updateRecentSearch`), inclusive a grafia do nome.
- **Entrada sem dados** (buscas de antes de 2026-11-27, ou de um perfil que não carregou): a home pergunta uma vez ao `/suggest`, que só consulta o banco do Gaply, e usa o resultado com nome e tag idênticos. Nunca chama a Riot por isso.

## Ranking

Página `/ranking/:region` (`/ranking` abre no BR; Flex por `?queue=flex`). O desenho saiu de várias rodadas com o dono em 2026-11-27 (https://claude.ai/artifact/V9vvCkPsJWjPGdgWhYJwkC). Primeiro ele escolheu o caminho do pódio com lista por elo; depois pediu um pódio menor, separado da lista, e uma lista contínua no lugar de duas tabelas. As regras de dados estão em `../api/.claude/rules/api-riot.md`.

- **De cima para baixo:**
  - Fila (Solo/Duo | Flex) e servidor (`AppSelect`).
  - Os dois cortes de PDL, com emblema, cor do tier e número de vagas.
  - O **pódio**: os três primeiros em cartões baixos, com a borda de cima em ouro (`highlight`), prata e bronze (`tier-silver`, `tier-bronze`), fora da lista.
  - A **lista contínua do 4º em diante**: todos os Challengers e, depois deles, os Grão-Mestres. Entre os dois elos, uma linha tracejada "Fim do Challenger · começa o Grão-Mestre" com o corte.
- **Scroll infinito** (pedido do dono, no lugar de páginas): a lista mostra 50 e revela mais 20 quando a pessoa chega perto do fim (`IntersectionObserver` com margem de 400px). O botão "Mostrar mais" fica junto, para quem navega pelo teclado. Tudo vem numa resposta só; o scroll só revela o que já chegou. A lista termina no último Grão-Mestre, então o rodapé com o aviso legal continua alcançável.
- Jogador sem nome guardado aparece como "nome ainda não carregado", sem link e com "?" no lugar do ícone. Com nome, leva ao perfil. O job também busca a foto (ícone de perfil) de cada um. Enquanto ela não chega, ou se a imagem falhar, aparecem as iniciais.
- Link **"Ranking"** no cabeçalho, antes do "Status", leva ao ranking do servidor da página.

## Status dos servidores (opção C)

Página `/status/:region` (`/status` abre no BR), escolhida pelo dono em 2026-11-27 entre três (https://claude.ai/artifact/VDUTZJZXur8bAfuq6dcNPo). As descartadas eram uma lista com uma linha de barras por servidor e uma grade de cartões com detalhe embaixo. As regras de dados (o que é alerta, o que é aviso, de onde vem o histórico) estão em `../api/.claude/rules/api-riot.md`.

- **Um servidor por vez.** No topo ficam as fichas dos 15 servidores, cada uma com um quadradinho na cor do estado e um link para `/status/{região}`. Abaixo vêm o nome e o estado do servidor escolhido, as barras de 90 dias (`StatusBars`; passar o mouse mostra o dia), três números (dias sem alerta, dias com alerta, alertas ativos), o feed (alertas de agora e encerrados agrupados por dia, com a linha do tempo de cada um) e, por último, os avisos `info`, com menos destaque.
- **Cores:** cada estado tem a sua (`pages/status/server-status.ts`): `success` para operacional, `info` para manutenção, `warning` para instável e `destructive` para crítico. Dia sem dado fica em `accent`, e a página explica que o histórico começa na primeira consulta. `win`/`loss` não são usados aqui: são resultado de partida.
- **Faixa de alerta** (`layout/server-alert-banner.tsx`, abaixo do cabeçalho do `SiteShell`): mostra o alerta mais grave do servidor da página (o da URL do jogador, BR fora dela) e "e mais N" quando há outros, com link para o status. Não aparece na própria página de status nem para avisos `info`. O X esconde os alertas exibidos até a Riot publicar uma atualização nova deles (`localStorage`, `gaply-dismissed-alerts`, até 50).
- **Link "Status"** no cabeçalho, ao lado do idioma, leva ao status do servidor da página.

## Grade animada da home

No topo da home, linhas de luz andam pela grade de vértice em vértice (`pages/home/components/grid-walkers.tsx`, canvas por cima do `bg-grid`). Em cada vértice, cada linha sorteia se segue em frente ou vira; ela deixa um rastro curto, vive de 6 a 12 s e é trocada por outra num vértice aleatório. É a opção F, escolhida pelo dono em 2026-11-27 entre seis (https://claude.ai/artifact/KoAtr7FKAddmH4mdFNfYzt), com os números que ele ajustou: 14 linhas, velocidade 1,3×, rastro de 3 quadrados e 50% de chance de virar (constantes no topo do componente). A cor vem do token `--grid-glow`. Fica parada (canvas vazio, só a grade) com `prefers-reduced-motion`, e para de desenhar quando sai da tela (`IntersectionObserver`) ou quando a aba fica em segundo plano.

## Sugestões na busca

O campo de Riot ID (`AppRiotIdSearch`, na home e no cabeçalho) sugere jogadores enquanto a pessoa digita: a partir de 2 letras, 250 ms depois da última tecla, até 8 nomes do servidor escolhido (`src/api/player-suggestions.ts` → `/api/players/{region}/suggest`). Cada sugestão mostra ícone, `nome#tag`, nível e emblema com elo. É uma combobox acessível: setas para andar, Enter para abrir, Esc para fechar, `aria-activedescendant` no campo. Clicar ou dar Enter numa sugestão abre o perfil e entra nas buscas recentes, como uma busca normal. Trocar o servidor refaz a sugestão. Só aparece quem o Gaply já conhece (ver `api-riot.md`); a busca exata por `nome#tag` continua valendo para qualquer um. Visual básico no padrão do site, sem protótipo (o dono pediu para ir direto, em 2026-11-26). A faixa de cima da home não tem mais `overflow-hidden`, porque cortava a lista.

## Mock

Cada página tem `services/mocks.ts`, chamado pelo service com um atraso artificial (`respond`). Os tipos (`*Dto`) no service são o contrato que a API vai ter que devolver. Ao ligar um endpoint, a função do service passa a usar o `base-service` e a função do mock correspondente morre; quando o último sair, o `mocks.ts` morre.

**Ligado à API até agora:** o perfil (`getPlayerProfile`, `refreshPlayer`), o histórico (`getPlayerMatches`), o resumo e os campeões (`getRecentSummary` e `getChampionStats`, que dividem uma única chamada a `/recent`, guardada em memória por jogador até o "Atualizar") e o detalhe (`getMatchRanks` ao abrir, `getMatchTimeline` na aba). A maestria (`getMastery`) também vem da API, buscada só quando a aba abre. A home (`getFreeRotation('br')`) e o ao vivo também vêm da API: não há mais mock em nenhuma tela, e os `mocks.ts` foram apagados.

O detalhe abre crescendo de altura em 520 ms (`detail-open`, `grid-template-rows` de 0fr a 1fr com fade) e fecha com o mesmo movimento ao contrário (`detail-close`). Durante o fechamento o painel continua montado e só sai no `animationend`; com `prefers-reduced-motion`, sai na hora. Com ele aberto, uma luz curta com rastro roda pela borda do card a cada 6 s (`detail-orbit`, SVG com `pathLength=100`), no espírito das linhas da home, e a borda fica em `primary/40` para a luz aparecer. Os dois foram pedidos pelo dono em 2026-11-27 e ficam parados com `prefers-reduced-motion`. No detalhe, o placar aparece na hora com o elo que já estiver guardado, e o resto mostra um skeleton até `/ranks` responder. O elo de cada jogador no detalhe é o emblema do tier (sem o nome, que fica no `title` e para leitor de tela), a divisão e os PDL (pedido do dono em 2026-11-26); quem não tem Solo/Duo aparece como "Sem classificação". Nome de jogador no detalhe e no ao vivo leva `PlayerTooltip` (`pages/jogador/components/player-tooltip.tsx`), a opção C escolhida pelo dono em 2026-11-26 entre quatro protótipos (https://claude.ai/artifact/Bs8inGzgPSLZyGJTyFfp72): uma "carta" com canto cortado, emblema do tier, `nome#tag` completo e elo com PDL, tingida pela cor do tier (`--tier`, ciano quando não há elo). Um reflexo na cor do tier (ciano sem elo) atravessa a carta a cada 1,5 s enquanto ela está aberta, como carta nova contra a luz (`card-sheen` no `global.css`; desligado com `prefers-reduced-motion`). A borda são duas camadas: `card-tooltip` (fundo na cor da borda, corte de 12px) e `card-tooltip-face` (o painel, 1px para dentro, corte de 11,6px). Com uma camada só, o `clip-path` corta a borda junto e os cantos chanfrados ficam sem contorno. As opções descartadas foram uma placa simples com um reflexo só ao abrir, uma foil holográfica com borda iridescente que seguia o mouse e um balão sem efeito. Partida que não é 5×5 (`participants.length !== 10`) não tem botão de detalhe. Erro no histórico mostra o texto de `loadError` com "Tentar de novo" no lugar da lista. Depois de "Atualizar", a parte de baixo do perfil remonta (`key={profile.updatedAt}`), e histórico e resumo vêm de novo. A página do jogador trata os erros assim:
- `PLAYER_NOT_FOUND` (Riot ID não existe) e `PLAYER_NOT_IN_REGION` (existe, mas não no servidor escolhido) mostram "Jogador não encontrado", cada um com o seu texto;
- `RIOT_BUSY` mostra o tempo para tentar de novo (`data.retryAfterSeconds`) e um botão "Tentar de novo";
- `RIOT_UNAVAILABLE`, `RIOT_KEY_REJECTED` e falha de rede mostram "dados da Riot indisponíveis" e o mesmo botão.

O "Atualizar" não recarrega a página: troca o perfil pelo que a API devolveu. Quando a API recusa (`PLAYER_REFRESH_COOLDOWN` ou `RIOT_BUSY`), aparece um aviso abaixo do botão com os segundos que faltam, e os dados antigos continuam na tela. Nenhum desses erros vira toast: o lugar da mensagem é a própria página.

## Imagens: direto do Data Dragon, no navegador

Decisão do dono (2026-11-26): campeão, item, feitiço, runa e ícone de perfil são carregados **pelo navegador direto do Data Dragon** (`ddragon.leagueoflegends.com`), a CDN estática e pública da Riot. É a única exceção ao "o frontend não fala com a Riot": o Data Dragon não usa chave, não tem rate limit e não gasta o orçamento da `api-riot.md`. A alternativa descartada era a API do Gaply baixar e servir as imagens: dava trabalho de cache e armazenamento sem ganho.

Como está montado:

- **`src/api/data-dragon.ts`** é o único lugar que conhece o Data Dragon: monta as URLs (`dataDragonImage.champion/item/spell/profileIcon/rune`) e descobre a versão do patch. Fica em `api/` porque é HTTP, mas usa `fetch` direto e não o `apiClient`: não é a API do Gaply, não tem envelope nem token.
- **A versão vem do próprio Data Dragon** (`/api/versions.json`), buscada **uma vez** pelo navegador e compartilhada por `useDataDragonVersion()` (`src/hooks/`). É um JSON estático, sem chave, da mesma CDN; não gasta o orçamento da Riot. Se falhar, as imagens ficam nos substitutos e a próxima tela que montar tenta de novo.
- **`AppGameImage`** (`src/components/app-game-image`) é a única tag `<img>` de jogo: `loading="lazy"`, e qualquer erro (versão ausente, imagem que não existe naquele patch) cai no `fallback` em vez de mostrar ícone quebrado. `AppChampionIcon` é ela com as iniciais do campeão como substituto, recorte de 12% para tirar a moldura que o Data Dragon põe no quadrado, e o nível no canto.
- O DTO carrega **o que a imagem precisa, não o id numérico cru**: `championKey` (o id do Data Dragon: `MonkeyKing`, não `Wukong`; `LeeSin`, não `Lee Sin`) e `championName` (o nome exibido), `items` (ids numéricos, o Data Dragon usa o próprio número), `summonerSpells` (`SummonerFlash`…), `keystoneIcon` e `secondaryStyleIcon` (caminho do ícone da runa, `perk-images/...`), `profileIconId`. Traduzir o id numérico da Riot (campeão, feitiço, runa) nesses valores é trabalho da **API do Gaply**, com os JSON do Data Dragon; a tela não carrega `champion.json` nem `runesReforged.json`.
- **Emblemas de elo** não estão no Data Dragon. Vêm do pacote oficial `ranked-emblems-latest.zip` da documentação do portal da Riot (`Rank=<Tier>.png`, 1000×1000, ~5 MB no total), reduzidos para **192×192 WebP** (~120 KB no total) em `frontend/public/ranked/<tier>.webp` e exibidos por `TierEmblem`. Quando a Riot trocar os emblemas, repetir: baixar o pacote, `ffmpeg -i "Rank=X.png" -vf "scale=192:192:flags=lanczos,format=yuva420p" -c:v libwebp -quality 88 x.webp`.
- **Capacetes de 2019 descartados** (dono, 2026-11-26): o pacote antigo (`ranked-emblems.zip` de 2020, hoje só no Internet Archive) não tem Esmeralda, que é de 2023, e misturar estilos não serve. Não reabrir sem o dono.
- **CommunityDragon** (molduras de nível, emblemas de maestria e outros arquivos extraídos do jogo) **não** é usado: não é oficial e muda sem aviso. Usar exige decisão do dono.
- Só imagem vem de CDN. Fonte, script e CSS continuam auto-hospedados.

## Roteiro de verificação

1. `/` sem sessão → home pública, sem redirecionar para o login.
2. Buscar `Kaito` (sem tag) → "Use o formato Nome#TAG…" abaixo do campo, sem navegar.
3. Buscar `Kaito#BR1` → `/player/br/Kaito-BR1` (e `/jogador/br/Kaito/BR1` redireciona para lá); ao voltar à home, aparece em "Buscas recentes"; o X remove.
4. Perfil → cartões de Solo/Duo e Flex, resumo de 20, 10 partidas e "Carregar mais"; clicar traz as restantes e o botão some.
4a. Abas Campeões e Maestria → só o painel de cima troca, girando como um cubo para cima; os filtros e as partidas continuam no mesmo lugar e com a mesma partida expandida. Para ver o meio do giro, desacelere no console: `.cube-face-in,.cube-face-out{animation-duration:6s !important}`; com `80ms` dá para ver o esqueleto ficar na face nova até os dados chegarem.
5. Filtro ARAM → só ARAM, lista recomeça.
6. Expandir uma partida → Placar com 5 duelos; a linha do jogador destacada; Timeline mostra o carregamento e depois o gráfico.
7. Selo "Ao vivo" → página ao vivo com relógio andando; "Voltar ao perfil" volta.
8. Repetir em en-US e no tema claro (botões do cabeçalho).
9. Imagens: fotos de campeão, ícone de perfil, emblemas de elo, itens, feitiços e runas aparecem no perfil, no detalhe, no ao vivo (inclusive banimentos) e na rotação da home. Bloqueando `ddragon.leagueoflegends.com` no DevTools (Network › Block request domain), tudo cai nos substitutos (iniciais e quadrados) sem ícone quebrado; os emblemas de elo continuam, porque são locais.
