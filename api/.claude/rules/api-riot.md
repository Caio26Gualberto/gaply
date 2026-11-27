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

Evento: `PLAYER_CREATED` (Info, `LogContext.Players`) na primeira busca de um jogador. Busca em cache e atualização não logam: são o caminho normal.

## Roteiro de verificação

1. `dotnet build Gaply.slnx -c Release -warnaserror` limpo.
2. Subir a API sem `Riot:ApiKey` → uma linha `WARN ... RIOT_KEY_MISSING` no boot, e `/health` responde 200.
3. No `/hangfire`, disparar `game-data:refresh` → `INFO ... GAME_DATA_REFRESHED` com a versão atual e contagens na casa de 170 campeões, 30 feitiços e 60 runas. Disparar de novo, sem versão nova → nenhuma linha nova.
4. Limitador: 101 chamadas seguidas no mesmo roteamento → as 20 primeiras na hora, a 21ª depois de ~1 s, a 101ª recusada com espera de ~116 s; outro roteamento continua livre. (Verificado em 2026-11-26 com um console descartável sobre o `RiotRateLimiter`.)
5. Com a chave, `GET /api/players/kr/Hide%20on%20bush/KR1` → 200 `PLAYER_FOUND` em ~2 s, com elo, e linha `PLAYER_CREATED`. Repetir com outra caixa (`hide%20ON%20bush/kr1`) → mesmo jogador, na hora, sem linha nova.
6. Riot ID inexistente → 404 `PLAYER_NOT_FOUND`. O mesmo Riot ID em `euw` → 404 `PLAYER_NOT_IN_REGION`. `xx` como servidor → 400 `PLAYER_REGION_INVALID`; nome de 2 letras → 400 `PLAYER_RIOT_ID_INVALID`.
7. `POST .../refresh` logo depois da primeira busca → 429 `PLAYER_REFRESH_COOLDOWN`, header `Retry-After` e `data.retryAfterSeconds` iguais. Depois de 2 min → 200 `PLAYER_REFRESHED` com `updatedAt` novo.
8. No site, `/jogador/kr/Hide on bush/KR1` mostra o perfil real. "Atualizar" duas vezes seguidas: a primeira atualiza ("Atualizado este minuto"), a segunda mostra o aviso com os segundos. `/jogador/euw/...` e um nome inexistente mostram cada um o seu texto de "não encontrado".
9. Chave vencida → 503 `RIOT_KEY_REJECTED` e linha `RIOT_KEY_REJECTED`; no site, "dados da Riot indisponíveis" com "Tentar de novo".

Passos 1 a 8 verificados em 2026-11-26. O passo 9 ainda não foi verificado.
