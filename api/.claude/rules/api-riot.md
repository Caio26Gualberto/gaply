---
paths:
  - "**/Gaply.Application/Riot/**"
  - "**/Gaply.Infra.Data/Riot/**"
  - "**/Gaply.Application/GameData/**"
  - "**/Gaply.Workers/**/GameData/**"
  - "**/Gaply.Application/Players/**"
  - "**/Gaply.Application/Matches/**"
---

# Decisões — API da Riot: o que a chave libera e como gastar o orçamento

A API do Gaply é o único ponto que fala com a Riot. Tudo o que a tela mostra sai daqui, e cada chamada à Riot gasta de um orçamento pequeno e compartilhado por todos os jogadores do site. Esta rule diz o que a chave libera, quanto ela aguenta e as três decisões que valem para qualquer feature que chame a Riot.

## A chave de desenvolvimento (levantado em 2026-11-26)

O projeto usa a **chave de desenvolvimento** enquanto não tem a de produção. Ela:

- **Expira a cada 24 horas.** Gerar outra no portal (developer.riotgames.com) e trocar no `appsettings.Development.json`. Chave vencida responde 401/403 em tudo.
- Tem **limite de aplicação de 20 requisições por segundo e 100 a cada 2 minutos**, contado **por roteamento** (`br1`, `americas`…). O limite de 2 minutos é o que aperta.
- Não pode ser usada em produto público. A política da Riot proíbe.

Os limites por método são bem mais altos que o da aplicação e só importam nos endpoints de ladder (`challengerleagues`, `masterleagues`, `grandmasterleagues`: 30 a cada 10s e 500 a cada 10min).

### Endpoints de LoL que a chave libera e para que servem

| Tela | API | Endpoint | Roteamento |
|---|---|---|---|
| Busca | ACCOUNT-V1 | `/riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}` → `puuid` | regional (`americas`) |
| Busca | ACCOUNT-V1 | `/riot/account/v1/region/by-game/lol/by-puuid/{puuid}` → servidor do jogador | regional |
| Perfil | SUMMONER-V4 | `/lol/summoner/v4/summoners/by-puuid/{puuid}` → ícone e nível | plataforma (`br1`) |
| Perfil | LEAGUE-V4 | `/lol/league/v4/entries/by-puuid/{puuid}` → elo por fila | plataforma |
| Perfil | CHAMPION-MASTERY-V4 | `.../champion-masteries/by-puuid/{puuid}/top`, `.../scores/by-puuid/{puuid}` | plataforma |
| Perfil | LOL-CHALLENGES-V1 | `/lol/challenges/v1/player-data/{puuid}` | plataforma |
| Histórico | MATCH-V5 | `/lol/match/v5/matches/by-puuid/{puuid}/ids` | regional |
| Histórico | MATCH-V5 | `/lol/match/v5/matches/{matchId}` | regional |
| Histórico | MATCH-V5 | `/lol/match/v5/matches/{matchId}/timeline` | regional |
| Ao vivo | SPECTATOR-V5 | `/lol/spectator/v5/active-games/by-summoner/{puuid}` | plataforma |
| Extras | LEAGUE-V4 | ladders de challenger/grandmaster/master e `entries/{queue}/{tier}/{division}` | plataforma |
| Extras | CHAMPION-V3 | `/lol/platform/v3/champion-rotations` | plataforma |
| Extras | LOL-STATUS-V4 | `/lol/status/v4/platform-data` | plataforma |

**Não estão na chave:** `tournament-v5` (só o stub) e os endpoints que exigem login com a conta Riot (RSO). Nenhum faz parte do escopo atual.

Busca por nome de invocador não existe mais: a entrada é sempre o Riot ID (`nome#tag`) via ACCOUNT-V1, e tudo o resto anda pelo `puuid`.

Imagem e nome de campeão, item, runa e feitiço vêm do **Data Dragon** (CDN estático da Riot, sem chave e sem rate limit). Não gastam o orçamento e não passam pela API do Gaply: o navegador carrega direto (decisão do dono em 2026-11-26, detalhada em `frontend/.claude/rules/site-publico.md`). Cabe à API traduzir os IDs numéricos que a Riot devolve (campeão, feitiço, runa) para a chave e o caminho de ícone do Data Dragon que a tela usa.

## Quanto custa uma tela

Abrir um perfil do zero, com uma página de histórico, custa: conta (1) + summoner (1) + elo (1) + maestria (1) + IDs de partidas (1) + uma chamada por partida. Com 10 partidas são ~15 chamadas; com 20, ~25. Com 100 a cada 2 minutos, **sem cache o site aguenta uns 4 a 6 perfis novos a cada 2 minutos no total**, somando todos os visitantes. É por isso que as três decisões abaixo existem. A própria Riot recomenda cachear e não buscar o que não vai ser exibido.

## Decisão 1: cache no servidor é obrigatório

Toda resposta da Riot que a tela usa passa por cache na API. Nenhuma tela dispara chamada à Riot que outra visita recente já fez.

Partida terminada **nunca muda**: o detalhe de uma partida, uma vez buscado, não precisa ser buscado de novo. Perfil, elo e lista de partidas mudam, mas não a cada segundo.

### Como (decidido pelo dono em 2026-11-26)

- **Onde:** no Postgres do Gaply, em tabelas próprias. Sobrevive a reinício e deploy, e sustenta o "Atualizado há X" da tela. As alternativas eram cache só em memória (perde tudo a cada reinício) e Redis (infraestrutura nova sem necessidade com uma instância só); ambas foram descartadas.
- **Partida:** guardada uma vez e não buscada de novo. Timeline, quando buscada sob demanda (Decisão 3), também fica guardada.
- **Retenção:** um job do Hangfire apaga partidas (e timelines) muito antigas, para o banco não crescer sem limite. Prazo: **90 dias pela data em que a partida foi jogada** (decidido pelo dono em 2026-11-26). Partida apagada que volte a ser pedida no "carregar mais" é buscada de novo na Riot (uma chamada). A alternativa descartada era contar pelo último acesso: guarda mais o que é visto, mas pede uma escrita a cada leitura.
- **Perfil e elo:** a primeira visita busca na Riot e guarda com a data da busca. Visitas seguintes mostram o guardado com "Atualizado há X" e **não** buscam de novo sozinhas, por mais antigo que esteja. Só o botão **"Atualizar"** busca de novo, com espera de **2 minutos por jogador** entre duas atualizações. A alternativa descartada era atualizar sozinho quando o guardado passasse de N minutos: dado mais fresco, mas gasta o orçamento a cada visita.
- **Orçamento esgotado:** o limitador da API espera **até ~3 s** por vaga. Se não abrir, a resposta é um erro específico com o tempo para tentar de novo, e a tela continua mostrando o que já estiver guardado. As alternativas eram falhar na hora (falha demais em pico curto) e esperar até abrir vaga (tela carregando por até 2 minutos).

## Decisão 2: o histórico é paginado

A lista de partidas nunca vem inteira. O histórico carrega uma página pequena (o tamanho exato é decidido junto com a tela) e a próxima só é buscada quando o jogador pede ("carregar mais"). Cada partida da página custa uma chamada ao `matches/{matchId}`, então o tamanho da página é, diretamente, o custo de abrir o perfil.

## Decisão 3: timeline só sob demanda

`matches/{matchId}/timeline` (minuto a minuto: ouro, ordem de itens, eventos) **não** é buscado ao listar o histórico. Só quando o jogador abre o detalhe de uma partida específica e a parte que usa a timeline é exibida.

## A base: como a API fala com a Riot

Toda chamada passa por `IRiotClient.GetAsync<T>(route, path)` (`Application/Riot/Interfaces/`, implementado em `Infra.Data/Riot/RiotClient.cs`). Nenhum AppService monta URL da Riot nem usa `HttpClient` direto.

- **Servidor → roteamento:** `RiotRegions` (`Application/Riot/`) é a única tabela. O código da região é o mesmo da URL do site (`br`, `euw`…), igual ao `regions.ts` do frontend. Cada região tem três roteamentos:
  - `Platform` (`br1`): summoner, league, mastery, spectator, rotação;
  - `RegionalRoute` (`americas`, `europe`, `asia`, `sea`): match-v5;
  - `AccountRoute`: account-v1, que só existe em `americas`, `europe` e `asia`. Por isso `oce`, `sea`, `tw` e `vn` usam `asia` para a conta e `sea` para as partidas.
- **Caminho:** quem chama monta o `path` com `Uri.EscapeDataString` em todo pedaço que veio do usuário (nome, tag). O cliente recusa roteamento fora do formato esperado (`ArgumentException`), para nenhum valor de fora virar host.
- **Resposta:** `RiotResponse<T>` com `ERiotCallStatus`:
  - `Ok`;
  - `NotFound` (jogador ou partida que não existe; não é erro);
  - `RateLimited` (com `RetryAfter`);
  - `KeyRejected` (chave ausente, vencida ou endpoint fora da chave);
  - `Unavailable` (Riot fora, timeout de 10 s ou status inesperado).

  O AppService traduz cada um num `Result` com code próprio. Os codes nascem com a primeira feature que os devolve, não antes.

### O limitador (`RiotRateLimiter`, Singleton)

- **Orçamento por roteamento**, como a Riot conta: `br1` e `americas` não dividem orçamento.
- **Janela deslizante:** guarda o instante de cada chamada e só libera se todas as janelas tiverem vaga. Começa com os limites da chave de desenvolvimento (20/1 s e 100/120 s) e **adota os que a Riot informa** no cabeçalho `X-App-Rate-Limit` de cada resposta. A chave de produção é aplicada sozinha, sem configuração. A deslizante é mais conservadora que a janela fixa da Riot; o preço é, no máximo, esperar um pouco mais que o necessário.
- **Espera de até 3 s** (`RiotClient.MaxBudgetWait`), conforme a Decisão 1. Se a vaga demorar mais, devolve `RateLimited` com o tempo até abrir, sem esperar à toa.
- **429 da Riot:** respeita o `Retry-After` (10 s se não vier) e bloqueia o roteamento inteiro até lá. Só não bloqueia quando `X-Rate-Limit-Type: service`: nesse caso o limite é do serviço da Riot, não do nosso orçamento.
- Os limites por método (só os de ladder são menores que o da aplicação) **não** são controlados. Quando a feature de ladder existir, ela trata.

### A chave

`Riot:ApiKey` vem do `appsettings.Development.json` (fora do Git) ou da variável `Riot__ApiKey` em produção. Sem chave a API sobe mesmo assim: o boot emite `RIOT_KEY_MISSING` (Warning) e toda chamada devolve `KeyRejected` sem sair da máquina. A chave nunca entra em log.

### Eventos de log (`LogContext.Riot`)

| Evento | Nível | Quando |
|---|---|---|
| `RIOT_KEY_MISSING` | Warning | boot sem chave, e cada chamada tentada sem ela |
| `RIOT_BUDGET_EXHAUSTED` | Warning | o limitador não abriu vaga em 3 s |
| `RIOT_RATE_LIMITED` | Warning | a Riot respondeu 429 |
| `RIOT_KEY_REJECTED` | Error | 401/403: chave vencida (a de dev dura 24 h) ou endpoint fora da chave |
| `RIOT_UNAVAILABLE` | Error | falha de rede, timeout ou status inesperado |

404 não é logado: é resposta normal ("jogador não existe").

## Dados estáticos: IDs da Riot → Data Dragon

A Riot devolve IDs numéricos (campeão `62`, feitiço `4`, runa `8112`), e a tela usa a chave e o ícone do Data Dragon (`MonkeyKing`, `SummonerFlash`, `perk-images/...png`). Quem traduz é a API, com `IGameDataAppService.GetAsync()` (`Application/GameData/`):

- **Fonte:** `DataDragonSource` (`Infra.Data/Riot/`) lê `versions.json` e, da versão mais nova, `champion.json`, `summoner.json` e `runesReforged.json` (en_US). Ela não usa chave nem gasta o orçamento.
- **Guarda:** em memória (`GameDataStore`, Singleton), não no banco. São ~100 KB que se recompõem em um segundo a cada boot, e não há o que preservar.
- **Carga:** carrega sozinho na primeira vez que alguém pede, e o job `game-data:refresh` atualiza todo dia às 06:00 (`America/Sao_Paulo`). Se a versão não mudou, não baixa nada. Se a atualização falhar, os dados anteriores continuam valendo.
- **Nome do campeão só em inglês** (en_US). Quase todos os nomes são iguais em pt-BR; os que diferem ("Nunu e Willump") ficam em inglês até haver motivo para guardar os dois idiomas.

- **Itens** (decidido pelo dono em 2026-11-27): o `item.json` é baixado em `pt_BR` e `en_US` junto com o resto, e a API entrega cada item por `GET /api/game-data/items/{id}?lang=pt-BR|en-US` (cai em pt-BR para idioma desconhecido). O resultado tem nome, preço total, atributos e efeito.
  - A descrição do Data Dragon vem com marcação própria (`<stats>`, `<passive>`, `<br>`). A API a transforma em texto: os atributos são as linhas de dentro de `<stats>`; o efeito é o resto, sem tags, com uma linha em branco entre os efeitos.
  - Fica em memória, como o resto dos dados estáticos (863 itens por idioma em 2026-11-27).
  - A alternativa descartada era o navegador baixar o `item.json`: cerca de 700 KB por idioma, e ampliaria a regra de o navegador só pegar imagens do Data Dragon.
  - Rate limit `game-data`: 300 por minuto por IP.
  - **Página de item** (2026-11-28): o item agora também guarda o preço da receita, o valor de venda, se é comprável, as partes (`from`), o que ele vira (`into`), as categorias (`tags`) e os mapas em que existe. O tooltip continua no mesmo endpoint e só recebe campos a mais. `GET /api/game-data/items/{id}/page?lang=` devolve o item, a árvore de partes já com nome e preço (até 3 níveis) e a lista "vira em". Code de sucesso: `ITEM_PAGE_FOUND`; item desconhecido → 404 `ITEM_DATA_NOT_FOUND`.
  - O `into` do Data Dragon mistura variantes de outros modos (Arena, ARAM) com o mesmo nome. A lista "vira em" só traz itens compráveis que existem em pelo menos um mapa do item, um por nome (o de menor id), ordenados por preço. Verificado em 2026-11-28: a Picareta vira em 18 itens, sem repetidos, e o Mata-Cráquens tem as 3 partes com subpartes.

Eventos (`LogContext.GameData`): `GAME_DATA_REFRESHED` (Info, com versão e contagens) e `GAME_DATA_REFRESH_FAILED` (Error, e o job relança para o retry do Hangfire).

## Jogador: busca e atualização (`Players`)

Endpoints públicos (`[AllowAnonymous]`), com rate limit por IP (`abuso-e-limites.md`):

| Endpoint | Faz | Custo na Riot |
|---|---|---|
| `GET /api/players/{region}/{gameName}/{tagLine}` | acha o jogador | 0 se já está guardado; 3 na primeira vez (conta, summoner, elo) |
| `POST /api/players/{region}/{puuid}/refresh` | botão "Atualizar" | 3 (conta pelo puuid, summoner, elo) |

**O que é guardado** (tabela `Players`, uma linha por `puuid` + servidor):
- nome e tag como a Riot devolve, mais as versões minúsculas (`GameNameKey`/`TagLineKey`) para a busca não depender de maiúscula;
- ícone, nível e elo de Solo/Duo e Flex (`RanksJson`; outras filas são descartadas, e Mestre ou acima sai sem divisão);
- `RefreshedAt` (o "Atualizado há X") e `RefreshRequestedAt` (a espera de 2 minutos).

As duas datas são separadas para uma atualização que falhou na Riot não mostrar "Atualizado agora" sobre dado velho.

**Decisões**
- **Busca pelo nome guardado primeiro.** Riot ID que já está na tabela responde sem chamar a Riot. O preço: se o jogador trocou de nome, a busca pelo nome antigo ainda acha ele até alguém clicar em "Atualizar". Pelo nome novo, a conta é buscada, o `puuid` já existe e só o nome é corrigido (1 chamada).
- **Jogador guardado pela metade é completado na busca.** Quem entra na tabela pelo elo do detalhe ou do ao vivo vem só com o que a partida traz. Do ao vivo, ícone e nível chegam como 0, porque o spectator não informa o nível. Registro com `SummonerLevel` 0 não conta como guardado: a busca segue como numa primeira visita (conta, summoner e elo, 3 chamadas) e só então grava `RefreshedAt`. Antes disso, o perfil de um desses jogadores abria sem ícone, com nível 0 e "Atualizado agora" (corrigido em 2026-11-26).
- **Riot ID que não existe não é guardado.** Cada busca errada gasta uma chamada (2 quando a conta existe, mas não no servidor escolhido). O rate limit por IP é a proteção por enquanto. Cachear "não existe" fica para quando o volume pedir.
- **`PLAYER_NOT_IN_REGION` é diferente de `PLAYER_NOT_FOUND`.** A conta da Riot é global e o perfil de LoL é por servidor. Dizer "existe, mas não neste servidor" poupa a pessoa de achar que errou o nome.
- **A espera do "Atualizar" vive no `WHERE`** (`IPlayerRepository.TryClaimRefreshAsync`): duas atualizações simultâneas do mesmo jogador não gastam o orçamento duas vezes. Se a Riot falhar depois da reserva, a reserva é devolvida (`ReleaseRefreshClaimAsync`), e a pessoa pode tentar de novo sem esperar os 2 minutos.
- **Datas truncadas em microssegundo** antes de gravar, porque o Postgres guarda microssegundo e a devolução da reserva compara igualdade.
- **`inGameSince` sai sempre `null`** até a fatia de partida ao vivo: consultar o spectator custaria 1 chamada por visita de perfil.
- `Players` está em `AuditPolicy.Ignored`: é cópia de dado da Riot, não ação de usuário.

| Code | HTTP | Quando |
|---|---|---|
| `PLAYER_FOUND` / `PLAYER_REFRESHED` | 200 | sucesso |
| `PLAYER_REGION_INVALID` | 400 | servidor fora de `RiotRegions` |
| `PLAYER_RIOT_ID_INVALID` | 400 | nome fora de 3–16 ou tag fora de 2–5 caracteres (mesma regra do `parseRiotId` do frontend) |
| `PLAYER_NOT_FOUND` | 404 | Riot ID não existe (ou `puuid` nunca buscado, no refresh) |
| `PLAYER_NOT_IN_REGION` | 404 | conta existe, sem perfil de LoL no servidor |
| `PLAYER_REFRESH_COOLDOWN` | 429 | menos de 2 min desde a última atualização; `data.retryAfterSeconds` |
| `RIOT_BUSY` | 429 | orçamento da Riot sem vaga em 3 s; `data.retryAfterSeconds` |
| `RIOT_KEY_REJECTED` | 503 | chave ausente ou vencida |
| `RIOT_UNAVAILABLE` | 503 | Riot fora, timeout ou status inesperado |

**Sugestões de nome** (`GET /api/players/{region}/suggest?q=`), decidido pelo dono em 2026-11-26:
- A Riot não tem busca por começo de nome, só a exata por `nome#tag`. O autocompletar usa só a tabela `Players`: custo zero na Riot, e sugere apenas quem o Gaply já viu.
- `q` é o começo do nome, a partir de 2 letras; com `#`, também filtra o começo da tag. Volta até 8 jogadores do servidor, nesta ordem: nome idêntico primeiro, depois nomes mais curtos, depois maior nível.
- Rate limit `player-suggest`: 120 por minuto por IP, porque a tela pergunta enquanto a pessoa digita (com espera de 250 ms).
- ⚠️ A busca é `LIKE 'x%'` sobre `GameNameKey`. No Postgres com a colação padrão, ela não usa o índice `(Region, GameNameKey, TagLineKey)` e varre a tabela. Serve enquanto a tabela tiver poucas centenas de milhares de linhas. Quando crescer, o caminho é um índice com `text_pattern_ops` (só no Postgres, isolado na migration).

**Ingestão para as sugestões:** toda partida que a API busca na Riot registra os 10 jogadores dela em `Players` (`RecordSeen`), com nome, tag, ícone e nível que a partida já traz, sem chamada extra. Cada perfil novo aberto traz até ~200 nomes.
- Um jogador já guardado e completo não é tocado.
- Um guardado pela metade só é atualizado se a partida for mais nova que o que está guardado.
- O registro acontece fora do lock da partida, porque o `KeyedLocks` é por faixas e um lock dentro de outro pode travar.
- As partidas guardadas antes de 2026-11-27 não foram reprocessadas.

**Registro completo vs. pela metade:** um jogador só conta como guardado para a busca (sem chamar a Riot) quando tem `SummonerLevel > 0` **e** `RanksRefreshedAt` preenchido. Os vindos de partida (`RecordSeen`) não têm elo, e os vindos do ao vivo não têm nível. Os dois são completados na primeira busca (3 chamadas).

**Maestria** (`GET /api/players/{region}/{puuid}/mastery`): os 10 campeões com mais pontos (`champion-mastery-v4` top, 1 chamada), buscados só quando alguém abre a aba Maestria. Ficam guardados no jogador (`MasteryJson`, já com chave e nome do Data Dragon, e `MasteryRefreshedAt`). Só são buscados de novo quando o "Atualizar" deixa `RefreshedAt` mais novo que a maestria guardada. Code de sucesso: `PLAYER_MASTERY_FOUND`. Os erros são os mesmos do jogador.

Evento: `PLAYER_CREATED` (Info, `LogContext.Players`) na primeira busca de um jogador. Busca em cache e atualização não logam: são o caminho normal.

### Histórico de elo: foto a cada busca (decidido pelo dono em 2026-11-27)

A Riot não tem histórico de elo nem PDL por partida em nenhum endpoint, nem com a chave de produção (conferido no portal em 2026-11-27). O `RanksJson` do jogador é só o elo **atual** e é sobrescrito. Para ter histórico, toda vez que o Gaply busca o elo de alguém na Riot, ele grava uma foto na tabela `PlayerRankSnapshots`.

- **Onde nasce a foto:** em `PlayerAppService`, logo depois de gravar o elo novo: na primeira busca, no jogador completado, no "Atualizar" e no `FetchRanks`. O `FetchRanks` atende o detalhe da partida, o ao vivo e as duplas. Custo na Riot: zero, porque a chamada de elo já acontecia.
- **Uma linha por fila, só quando algo mudou.** Antes de gravar, a foto é comparada com a última da mesma fila (tier, divisão, PDL, vitórias e derrotas). Igual, não grava. Cada linha corresponde a uma mudança real: partida, decaimento ou virada de temporada. A tabela cresce no ritmo das partidas, não das visitas.
- **Sem lock próprio.** Duas buscas simultâneas do mesmo jogador podem gravar a mesma foto duas vezes. É raro, e o efeito é um ponto repetido no gráfico. O `FetchRanks` já roda sob o lock do jogador, e o `KeyedLocks` não é reentrante.
- **Sem retenção.** Uma linha tem ~60 bytes. Mesmo com 1 milhão de mudanças, são ~60 MB.
- **O que a foto não dá:** PDL por partida. Só quando vitórias + derrotas sobem exatamente 1 entre duas fotos, a diferença de PDL é daquela partida. Com mais de uma partida entre as fotos, o gráfico só liga os pontos. Distribuir a diferença entre as partidas seria elo estimado (`politicas-riot.md`).
- **Mestre para cima pode ter foto diária de todo mundo** pelas listas de liga (3 chamadas por fila e servidor). Não está ligado: a decisão do dono foi só a foto a cada busca.
- ⚠️ **O `puuid` é cifrado por aplicação.** As fotos gravadas com a chave de desenvolvimento podem não casar com o `puuid` da chave de produção. Na troca de chave, conferir antes de manter a tabela.
- `PlayerRankSnapshots` está em `AuditPolicy.Ignored`, como `Players`.

**Leitura** (`GET /api/players/{region}/{puuid}/rank-history`, rate limit `player-history`, custo zero na Riot): as fotos das duas filas do último ano (`RankHistoryWindow`), em ordem de data. A janela evita uma lista sem fim sem paginar um gráfico. O site filtra fila e período. Code de sucesso: `PLAYER_RANK_HISTORY_FOUND`; jogador nunca buscado → `PLAYER_NOT_FOUND`. A tela é a aba Elo (`frontend/.claude/rules/site-publico.md`). O PDL por partida ficou de fora por decisão do dono (2026-11-28).

## Histórico, resumo, detalhe e timeline (`Matches`)

| Endpoint | Faz | Custo na Riot |
|---|---|---|
| `GET /api/players/{region}/{puuid}/matches?queue=&start=` | página de 10 partidas | 1 pela lista de IDs (só na primeira vez, depois de "Atualizar" ou ao passar do que está guardado) + 1 por partida nunca buscada |
| `GET /api/players/{region}/{puuid}/recent` | resumo, top 5 campeões e até 5 duplas das últimas 20 | o mesmo, para as 20 primeiras |
| `GET /api/players/{region}/{puuid}/teammates/ranks` | elo das duplas, ao abrir a aba "Jogou junto" | 1 por dupla sem elo guardado nas últimas 6 h (no máximo 5) |
| `GET /api/matches/{region}/{matchId}/ranks` | elo dos 10 jogadores, ao abrir o detalhe | 1 por jogador sem elo guardado nas últimas 6 h |
| `GET /api/matches/{region}/{matchId}/timeline` | aba Timeline | 1 na primeira vez; depois fica guardada |

A primeira visita a um perfil custa ~24 chamadas (3 do perfil + 1 da lista + 20 partidas). Decidido pelo dono em 2026-11-26: o resumo e os campeões usam as **últimas 20**. A alternativa era 10, com metade do custo.

### Como é guardado

- **`Matches`**: uma linha por partida, com a **projeção** já pronta para a tela (`MatchDto` em `PayloadJson`) e a timeline projetada (`TimelineJson`, nula até alguém abrir a aba). A resposta crua da Riot não é guardada: ocupa ~5× mais e nada do escopo usa o resto. Se a tela passar a precisar de um campo novo, as partidas antigas não o terão até saírem pela retenção.
- **`PlayerMatchLists` + `PlayerMatchEntries`**: a lista de IDs de cada jogador, **uma por filtro de fila** (0 = todas). A Riot filtra por fila na própria lista de IDs, então "Solo/Duo" não precisa baixar partidas de outras filas para achar 10. A ordem vem do número do ID da partida, que cresce no tempo.
- **Retenção:** o job `matches:purge-expired` (todo dia às 04:00) apaga de `Matches` o que terminou há mais de 90 dias. As listas de IDs ficam; se uma partida apagada voltar a aparecer numa página, é buscada de novo.

### Como a lista anda

- Lista que não existe, ou mais antiga que o "Atualizar" do jogador, pede os 20 IDs mais recentes (ou mais, se a página pedida passar disso). Visitas sem "Atualizar" não veem partidas novas, igual ao perfil (Decisão 1).
- Se nenhum dos IDs novos já estava guardado e vieram 20 cheios, houve mais de 20 partidas desde a última vez: a lista antiga é descartada, para não ficar buraco entre as novas e as velhas.
- "Carregar mais" além do guardado pede **100 IDs de uma vez** pelo deslocamento (`start`). Custa a mesma chamada que 10, e cobre as próximas páginas. Se o jogador jogou nesse meio-tempo, alguns IDs vêm repetidos e são ignorados; nenhum fica de fora.
- Duas requisições do mesmo jogador (histórico e resumo abrem juntos) não buscam a mesma partida duas vezes: `KeyedLocks` (Singleton, em memória) serializa por partida, por lista e por jogador. Serve para uma instância da API; com várias, o índice único vira a rede de segurança.

### Projeção

- **Campeão:** chave e nome pelo `championId` no Data Dragon. Não usa o `championName` da Riot, que diverge em alguns casos (`FiddleSticks`).
- **Feitiços e runas:** pelo catálogo do Data Dragon (runa principal = primeira escolha do `primaryStyle`; secundária = ícone do `subStyle`).
- **CS** = tropas + monstros neutros.
- **Posição:** a da Riot (`teamPosition`). Em modo sem rota (ARAM e modos especiais) ou quando vem vazia, a posição é a ordem do jogador no time, para o confronto de rotas parear 1×1.
- **Modos que não são 5×5** (ex.: fila 1750, com 18 jogadores): aparecem no histórico, mas sem detalhe (a tela esconde o botão) e não entram na contagem de posições do resumo nem nas duplas.
- **Duplas ("Jogou junto", decidido pelo dono em 2026-11-27):** saem das mesmas 20 partidas do resumo, sem chamada a mais (`TeammateStatsDto` em `RecentDto.Teammates`). Contam só os jogadores do mesmo time do jogador, em partidas 5×5, com 2 ou mais partidas juntos (`MinGamesTogether`). Vão até 5 (`TopTeammates`), ordenados por partidas juntos e depois por vitórias. Nome, tag, ícone e nível são os da partida mais recente. Jogador anônimo (sem `puuid`) não entra.
  - Cada dupla traz as partidas juntos (`Together`, da mais recente à mais antiga): resultado, o campeão do jogador, o da dupla e o KDA da dupla. A tooltip da tela usa isso.
  - O elo da dupla (`Rank` e `FlexRank`) no `/recent` vem só do que já está guardado em `Players` (`CachedRanks`, custo zero), como no histórico. Sem registro, vai nulo.
  - O elo de **todas** as duplas (pedido do dono em 2026-11-27) vem de `/teammates/ranks`, que a tela chama ao abrir a aba. É o mesmo `FetchRanks` do detalhe da partida: usa o elo guardado com menos de 6 h e pede à Riot o resto, até 5 chamadas. Dupla ausente da tabela é criada com nome, ícone e nível da partida. Code de sucesso: `TEAMMATE_RANKS_FOUND`; os erros são os do `/recent`. Rate limit: o mesmo do `/ranks` do detalhe.

### Elo dos outros jogadores (decidido pelo dono em 2026-11-26)

O elo dos outros 9 **não** é buscado ao listar. A página de partidas preenche `rank` só de quem já está na tabela `Players` (custo zero). Ao abrir o detalhe, a tela chama `/ranks`. Ele usa o elo guardado se tiver menos de **6 horas** e, para o resto, pede o elo à Riot (1 chamada por jogador). O jogador ausente da tabela é criado com nome, ícone e nível da partida, então um perfil dele aberto depois já começa guardado. Se o orçamento acabar no meio, a resposta sai com `complete: false` e o elo antigo (ou nenhum) de quem faltou.

| Code | HTTP | Quando |
|---|---|---|
| `MATCHES_FOUND` / `RECENT_MATCHES_FOUND` / `MATCH_TIMELINE_FOUND` / `MATCH_RANKS_FOUND` | 200 | sucesso |
| `MATCH_QUEUE_INVALID` | 400 | `queue` zero ou negativa |
| `MATCH_NOT_FOUND` | 404 | timeline ou elo de partida que o Gaply nunca guardou |
| `MATCH_TIMELINE_NOT_FOUND` | 404 | a Riot não tem timeline da partida |
| `PLAYER_NOT_FOUND`, `RIOT_BUSY`, `RIOT_UNAVAILABLE`, `RIOT_KEY_REJECTED` | | como no jogador |

Evento: `MATCHES_PURGED` (Info, `LogContext.Matches`), com quantas partidas o job apagou.

## Partida ao vivo (`LiveGames`)

| Endpoint | Faz | Custo na Riot |
|---|---|---|
| `GET /api/players/{region}/{puuid}/live` | se o jogador está em partida e, se está, a partida (times, campeões, feitiços, runas, banimentos, rota estimada) | 1 (spectator), guardado 2 min |
| `GET /api/players/{region}/{puuid}/live/ranks` | elo dos 10 na página ao vivo | 1 por jogador sem elo guardado nas últimas 6 h |

- **Selo "Ao vivo" no perfil** (decidido pelo dono em 2026-11-26): o site chama `/live` a cada visita ao perfil. A resposta (inclusive "não está em jogo") fica guardada **2 minutos** em memória (`TtlCache`) para todo mundo que abrir o mesmo jogador, então custa no máximo 1 chamada por jogador a cada 2 min. As alternativas eram verificar só na primeira busca e no "Atualizar" (o selo ficaria velho) e um botão sem selo (a pessoa clicaria sem saber se tem jogo).
- `/live` devolve `{ inGame, game }` com code `PLAYER_IN_GAME` ou `PLAYER_NOT_IN_GAME`, os dois 200 (desfecho como bool no DTO). O `inGameSince` saiu do perfil: o selo vem só de `/live`.
- `ParticipantRankDto` e `LiveParticipantDto` trazem `Rank` (Solo/Duo) e `FlexRank`. A chamada de elo da Riot já devolve as duas filas, então o Flex não custa nada a mais. O detalhe da partida usa só o `Rank`.
- O elo vem como no detalhe da partida: `/live` preenche só de quem já está guardado (custo zero). A página ao vivo chama `/live/ranks`, que reaproveita o `FetchRanks` do jogador com a mesma validade de 6 h.
- **Rota estimada:** a Riot não informa a posição na partida ao vivo. Para cada time, cada jogador recebe uma pontuação por rota: Golpear vale selva; Atirador e Curar valem atirador; Suporte e Exaustão valem suporte; Lutador, Tanque e Teleporte valem topo; Mago e Assassino valem meio. As tags vêm do `champion.json` do Data Dragon (`ChampionDataDto.Tags`). As rotas são distribuídas da maior pontuação para a menor, sem repetir. Confere bem em jogo normal (testado com um Desafiante BR em 2026-11-26); erra em escolhas fora do padrão, e a tela avisa que é estimativa.
- `gameStartTime` sai nulo enquanto a partida está na tela de carregamento (a Riot devolve 0); a tela mostra 0:00.
- Jogador anônimo (sem `puuid` na resposta) aparece sem nome clicável e sem elo.
- **Banimento vazio** (a Riot manda `championId: -1` quando alguém não baniu) é mantido na lista, na ordem da escolha, com `championKey` vazio. A tela mostra um quadrado tracejado com o símbolo de proibido (pedido do dono em 2026-11-26).

## Rotação grátis (`Champions`)

`GET /api/champions/{region}/rotation` (1 chamada a `champion-v3`, guardada **6 horas** em memória por servidor; a rotação muda uma vez por semana). A home usa `br`.

⚠️ **A Riot mudou o formato** da resposta: em 2026-11-26 o `champion-rotations` devolvia `{ "sr": [...], "newplayer": [...] }`, e não o `freeChampionIds` da documentação. O DTO aceita os dois (`Sr` primeiro).

Eventos: nenhum. Ao vivo e rotação são leitura com cache curto; falha da Riot aparece no `RIOT_*` do cliente.

## Ranking: Challenger e Grão-Mestre (`Ranking`, decidido pelo dono em 2026-11-27)

A `league-v4` devolve cada ladder numa chamada só: em 2026-11-27, no BR, eram 200 Challengers, 500 Grão-Mestres e 10.000 Mestres. Cada entrada traz `puuid`, PDL, vitórias, derrotas, `hotStreak`, `veteran`, `freshBlood` e `inactive`, **mas não o nome**. Cada nome custa 1 chamada à conta da Riot (`AccountRoute`, que no BR é `americas`, o mesmo orçamento das partidas). Nesse dia o Gaply conhecia só 19 dos 200 Challengers do BR.

- **Elos:** Challenger e Grão-Mestre, em Solo/Duo e Flex. Mestre ficou de fora: 10.000 nomes levariam dias com a chave de dev.
- **Servidores:** os 15 do `RiotRegions` (decidido pelo dono), com teto por rodada no job de nomes.
- **Nomes por job com teto:** o job pega as listas e busca na conta da Riot só os `puuid` que ainda não têm nome, no máximo **40 por região de conta por rodada** (`NamesPerRoutePerRun`; `americas`, `europe` e `asia` têm orçamentos separados). Isso deixa a maior parte do orçamento livre para quem estiver abrindo perfil. O plano era rodar uma vez por dia. Com o teto, a primeira rodada (~13 mil nomes somando os 15 servidores e as duas filas) levaria semanas, então o job roda **a cada 10 minutos**: com a chave de dev, o BR completa em ~6 h e as Américas em ~1 dia. Rodada sem nome faltando não chama a conta da Riot, só os ladders, que já estão guardados por 15 min. Os nomes entram em `Players` como registro pela metade, como no `RecordSeen`: o perfil se completa ao ser aberto, e os nomes passam a aparecer nas sugestões da busca. A Riot muda quem está nesses elos uma vez por dia, então, depois da primeira rodada, cada execução busca poucas dezenas de nomes.
- **PDL e ordem ao abrir a página:** as listas vêm da Riot e ficam 15 minutos em memória (`TtlCache`). Custam 1 chamada por elo e fila a cada 15 minutos, e o PDL acompanha as partidas. Quem entrou depois do job aparece sem nome até a próxima rodada.
- A alternativa descartada era o job gravar também PDL e ordem: nenhuma chamada ao abrir a página, mas até 24 h de atraso no PDL.
- Limites: com a chave de dev (100 a cada 2 min), a primeira rodada dos ~700 nomes do BR usa uns 14 min de orçamento. Com a de produção, que até onde se sabe é 500 a cada 10 s e 30.000 a cada 10 min (o limitador adota o valor real pelo cabeçalho), leva segundos. Os ladders têm limite próprio (30 a cada 10 s, 500 a cada 10 min), que o limitador ainda não controla; com 4 chamadas a cada 15 min por servidor, não chega perto.

### Como está construído

| Endpoint | Faz | Custo na Riot |
|---|---|---|
| `GET /api/ranking/{region}?queue=solo\|flex` | Challenger e Grão-Mestre na ordem do ranking, com cortes e vagas, e o nome de quem o Gaply já conhece | 2 chamadas (os dois ladders) a cada 15 min por servidor e fila; os nomes vêm do banco |

- **Ordem:** todos os Challengers por PDL (desempate por vitórias, depois `puuid`), depois todos os Grão-Mestres. Um Grão-Mestre pode ter mais PDL que o último Challenger (em 2026-11-27, no BR: 2.134 contra 2.104), porque a Riot só troca jogadores entre os elos uma vez por dia. A ordem segue a do jogo, e não o PDL puro.
- **Corte** de cada elo = o menor PDL da lista dele. **Vagas** = quantos estão na lista (200 e 500 no BR).
- **Lista inteira numa resposta** (700 jogadores, ~20 KB comprimidos): a tela revela de 50 em 50 e depois de 20 em 20. Paginar no servidor faria a ordem mudar entre um pedido e outro quando os ladders se renovam.
- **Nomes e fotos:** `IPlayerAppService.FindIdentities` (lê `Players`); o job grava com `RecordSeen`.
  - O ladder e a conta da Riot não trazem o ícone. Por isso o job também chama o `summoner-v4` (ícone e nível) de quem está sem nome ou sem ícone. Pedido do dono em 2026-11-27, ao ver a lista quase sem fotos.
  - Essa chamada sai do orçamento da plataforma (`br1`), separado do das contas, com o mesmo teto de 40 por rodada.
  - Cada jogador consultado fica marcado por 24 h em memória (`ranking:checked:*`). O ícone 0 é o ícone padrão do jogo, e sem a marca quem o usa seria consultado de novo a cada rodada.
  - O registro continua pela metade, sem elo: a busca por nome completa o jogador quando alguém abre o perfil.
  - Na primeira rodada com essa mudança, o top 20 do BR foi de 3 para 20 jogadores com foto.
- **Job `ranking:resolve-names`** (fila `ranking`, a cada 10 min): para na primeira chave recusada; região de conta que esbarrar no limitador fica de fora até a próxima rodada.
- Rate limit `ranking`: 60 a cada 5 min por IP.

| Code | HTTP | Quando |
|---|---|---|
| `RANKING_FOUND` | 200 | sucesso |
| `RANKING_QUEUE_INVALID` | 400 | `queue` que não é `solo` nem `flex` |
| `PLAYER_REGION_INVALID` | 400 | servidor fora de `RiotRegions` |
| `RIOT_BUSY`, `RIOT_UNAVAILABLE`, `RIOT_KEY_REJECTED` | | como no jogador |

Evento (`LogContext.Ranking`): `RANKING_NAMES_RESOLVED` (Info), com quantos nomes a rodada gravou e quantos ficaram pendentes.

## Status dos servidores (`ServerStatus`, decidido pelo dono em 2026-11-27)

O `status-v4` (`/lol/status/v4/platform-data`) informa só o que está **ativo agora**: manutenções (`maintenance_status`) e incidentes (`incident_severity`: `info`, `warning`, `critical`), cada um com título e atualizações em vários idiomas e com as plataformas afetadas. Não há histórico, disponibilidade nem componentes. A Riot também mantém incidentes antigos ativos: em 2026-11-27 o BR mostrava um `info` de 2024 sobre presentes, que também aparece no cliente do jogo.

- **Histórico próprio:** um job a cada 5 minutos consulta os 15 servidores do `RiotRegions` (1 chamada por servidor, cada um no próprio orçamento de plataforma). Ele grava cada incidente e manutenção pelo id da Riot, com as atualizações e as datas em que apareceu e sumiu. A página e a faixa leem do banco, sem chamar a Riot na hora. O histórico começa no dia em que o job entra no ar.
- **Dois níveis:**
  - **Alerta:** manutenção agendada ou em andamento e incidente `warning` ou `critical`.
  - **Aviso:** incidente `info`, com peso menor.
- **Página de status:** estado atual de cada servidor, barras de 90 dias por servidor (cada dia na cor do pior alerta; os `info` não pintam as barras e só aparecem na lista), incidentes ativos e histórico com a linha do tempo das atualizações. Disponibilidade é leitura do Gaply sobre os incidentes, nunca apresentada como medição da Riot.
- **Faixa:** só para alertas, no servidor da página atual, levando à página de status.
- **Retenção:** 90 dias depois de encerrado, apagado por job.

### Como está construído

| Endpoint | Faz | Custo na Riot |
|---|---|---|
| `GET /api/status?lang=` | os 15 servidores (estado e 90 dias), incidentes ativos e encerrados nos últimos 90 dias | 0: lê o banco, guardado 1 min em memória por idioma |
| `GET /api/status/{region}/alerts?lang=` | alertas ativos de um servidor, para a faixa | 0, guardado 1 min |

- **Tabelas:**
  - `ServerIncidents`: uma linha por incidente ou manutenção, única por `(Region, Kind, RiotId)`. Título e atualizações ficam em JSON, só em `pt_BR` e `en_US`; só entram as atualizações com `publish: true`.
  - `ServerStatusChecks`: uma linha por servidor, com a primeira e a última consulta que deram certo.
  - As duas ficam em `AuditPolicy.Ignored`.
- **Nível** (`EServerIncidentLevel`): `Info`; `ScheduledMaintenance` (`maintenance_status = scheduled`); `Maintenance` (qualquer outro status de manutenção); `Warning`; `Critical`. Manutenção `complete` ou `cancelled` conta como encerrada.
- **Encerramento:** o que estava aberto e sumiu da resposta da Riot ganha `ResolvedAt`. Se voltar, reabre (`ResolvedAt` volta a nulo).
- **Barras:** cada dia (no fuso da aplicação) leva o pior nível entre manutenção, `warning` e `critical` ativos naquele dia. Dias antes da primeira consulta do servidor saem `none`.
  - O início que conta para as barras é `ActiveSince`: para incidente, o `created_at` da Riot; para manutenção, a primeira consulta em que ela apareceu em andamento (o `created_at` da manutenção é o anúncio, não o começo).
  - O nível usado é o atual. Se um `warning` virar `critical`, o período inteiro aparece como crítico.
- **Estado do servidor:** pior alerta aberto, ou `unknown` se a última consulta que deu certo tem mais de 30 minutos (job parado ou chave vencida).
- **Job `server-status:poll`** (a cada 5 min): consulta os 15 servidores em sequência. Servidor que falha fica como está até a próxima rodada. Chave recusada interrompe a rodada na primeira recusa: a chave é a mesma para todos, e as outras 14 só repetiriam o erro no log.
- **Job `server-status:purge-expired`** (todo dia às 04:30): apaga o que encerrou há mais de 90 dias.
- Rate limit `server-status`: 120 por minuto por IP (a faixa pede a cada troca de servidor na navegação).

| Code | HTTP | Quando |
|---|---|---|
| `SERVER_STATUS_FOUND` / `SERVER_ALERTS_FOUND` | 200 | sucesso |
| `PLAYER_REGION_INVALID` | 400 | servidor fora de `RiotRegions` (mesmo code da rotação) |

Eventos (`LogContext.ServerStatus`), todos Info: `SERVER_INCIDENT_OPENED`, `SERVER_INCIDENT_RESOLVED`, `SERVER_INCIDENT_REOPENED` e `SERVER_INCIDENTS_PURGED`. Falha da Riot aparece no `RIOT_*` do cliente.

## Roteiro de verificação

1. `dotnet build Gaply.slnx -c Release -warnaserror` limpo.
2. Subir a API sem `Riot:ApiKey` → uma linha `WARN ... RIOT_KEY_MISSING` no boot, e `/health` responde 200.
3. No `/hangfire`, disparar `game-data:refresh` → `INFO ... GAME_DATA_REFRESHED` com a versão atual e contagens na casa de 170 campeões, 30 feitiços e 60 runas. Disparar de novo, sem versão nova → nenhuma linha nova.
4. Limitador: 101 chamadas seguidas no mesmo roteamento → as 20 primeiras na hora, a 21ª depois de ~1 s, a 101ª recusada com espera de ~116 s; outro roteamento continua livre. (Verificado em 2026-11-26 com um console descartável sobre o `RiotRateLimiter`.)
5. Com a chave, `GET /api/players/kr/Hide%20on%20bush/KR1` → 200 `PLAYER_FOUND` em ~2 s, com elo, e linha `PLAYER_CREATED`. Repetir com outra caixa (`hide%20ON%20bush/kr1`) → mesmo jogador, na hora, sem linha nova.
6. Riot ID inexistente → 404 `PLAYER_NOT_FOUND`. O mesmo Riot ID em `euw` → 404 `PLAYER_NOT_IN_REGION`. `xx` como servidor → 400 `PLAYER_REGION_INVALID`; nome de 2 letras → 400 `PLAYER_RIOT_ID_INVALID`.
7. `POST .../refresh` logo depois da primeira busca → 429 `PLAYER_REFRESH_COOLDOWN`, header `Retry-After` e `data.retryAfterSeconds` iguais. Depois de 2 min → 200 `PLAYER_REFRESHED` com `updatedAt` novo.
8. No site, `/player/kr/Hide on bush-KR1` mostra o perfil real. "Atualizar" duas vezes seguidas: a primeira atualiza ("Atualizado este minuto"), a segunda mostra o aviso com os segundos. `/player/euw/...` e um nome inexistente mostram cada um o seu texto de "não encontrado".
9. Chave vencida → 503 `RIOT_KEY_REJECTED` e linha `RIOT_KEY_REJECTED`; no site, "dados da Riot indisponíveis" com "Tentar de novo".

10. `GET .../matches?start=0` do mesmo jogador → 10 partidas, `hasMore: true`, em ~5 s na primeira vez e na hora depois. `start=10` e `start=20` continuam sem repetir. `queue=420` traz só Solo/Duo. `queue=450` de quem não joga ARAM → lista vazia, `hasMore: false`.
11. `GET .../recent` → 20 resultados (cada um com `win`, `championKey`, `championName` e o KDA da partida), KDA somado, posições, até 5 campeões e até 5 duplas (`teammates`). Verificado em 2026-11-27 com `Symbolic#Deat` no BR: 4 duplas, com os mesmos números que o op.gg mostrava para as últimas 20.
11b. Foto de elo: `POST .../refresh` de um jogador ranqueado → uma linha por fila em `PlayerRankSnapshots`. Forçar a busca de novo sem mudança no elo (zerar `RanksRefreshedAt` e abrir `/api/matches/{region}/{matchId}/ranks` de uma partida dele) → nenhuma linha nova para ele, e uma linha por fila para cada um dos outros 9. Verificado em 2026-11-27 com `Emily#Kimy` no BR. `GET .../rank-history` dela → as 2 fotos (Solo e Flex) com data; `puuid` desconhecido → 404 `PLAYER_NOT_FOUND`.
12. `GET /api/matches/kr/{matchId}/ranks` → elo dos 10, `complete: true`, ~3 s na primeira vez e na hora dentro de 6 h. `.../timeline` → ouro por minuto e eventos (primeiro abate, dragões, arauto, torres, nexus).
13. No site: o histórico real, o resumo das 20, o detalhe com elo de todos (skeleton enquanto carrega) e a Timeline. "Carregar mais" duas vezes → 30 partidas; as de modo não 5×5 sem botão de detalhe.
14. No `/hangfire`, disparar `matches:purge-expired` → `INFO ... MATCHES_PURGED` com a contagem.

15. `/live` de quem está em partida → `PLAYER_IN_GAME` com 10 jogadores, banimentos e rotas; de quem não está → `PLAYER_NOT_IN_GAME`. Repetir em menos de 2 min não chama a Riot. `/live/ranks` → elo dos 10.
16. `/api/champions/br/rotation` → lista de campeões grátis com chave e nome.
17. No site: perfil de quem está em jogo mostra o selo com relógio; o selo leva à página ao vivo com elo dos 10 (skeleton enquanto carrega); a home mostra a rotação real.

18. `/api/status` antes de qualquer consulta → 15 servidores `unknown`, 90 dias `none`. `/api/status/xx/alerts` → 400 `PLAYER_REGION_INVALID`.
19. No `/hangfire`, disparar `server-status:poll` com a chave válida → uma linha em `ServerStatusChecks` por servidor e os incidentes ativos em `ServerIncidents` (no BR, em 2026-11-27, o `info` "Presentes"), com `SERVER_INCIDENT_OPENED` no log. Disparar de novo → nenhuma linha nova de log. Com a chave vencida → uma única linha `RIOT_KEY_REJECTED`.
20. No site, `/status/br` → fichas dos 15 servidores, barras, números e avisos; a faixa aparece no topo das outras páginas só com alerta ativo do servidor da página, e o X a esconde até a próxima atualização da Riot.

21. `GET /api/ranking/br?queue=solo` → 200 Challengers e 500 Grão-Mestres, cortes preenchidos; a segunda chamada sai da memória. `queue=aram` → 400 `RANKING_QUEUE_INVALID`.
22. No `/hangfire`, disparar `ranking:resolve-names` → `RANKING_NAMES_RESOLVED` com até 120 nomes (40 por região de conta) e o restante como pendente; o ranking passa a mostrar esses nomes.
23. No site, `/ranking/br` → cortes, pódio e lista; descer carrega de 20 em 20, e a linha de corte aparece entre o 200º e o 201º.

Passos 21 a 23 verificados em 2026-11-27 (o ranking saiu em 1,6 s na primeira chamada e 71 ms na segunda; o job gravou 120 nomes e deixou 13.114 pendentes). Passos 18 e 19 verificados em 2026-11-27: 15 servidores consultados; incidentes ativos no BR (`info` "Presentes"), no NA (`critical` "Facebook login Issues", desde 20/11) e no ME (`info` de fila); a segunda rodada não criou linha nem log novos. Passos 1 a 8 e 10 a 17 verificados em 2026-11-26 (no 14, `Deleted=0`: nenhuma partida guardada tinha mais de 90 dias). O passo 9 ainda não foi verificado.
