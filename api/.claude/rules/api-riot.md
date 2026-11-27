---
paths:
  - "**/Gaply.Application/Riot/**"
  - "**/Gaply.Infra.Data/Riot/**"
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
- **Retenção:** um job do Hangfire apaga partidas (e timelines) muito antigas, para o banco não crescer sem limite. O prazo ainda não foi definido.
- **Perfil e elo:** a primeira visita busca na Riot e guarda com a data da busca. Visitas seguintes mostram o guardado com "Atualizado há X" e **não** buscam de novo sozinhas, por mais antigo que esteja. Só o botão **"Atualizar"** busca de novo, com espera de **2 minutos por jogador** entre duas atualizações. A alternativa descartada era atualizar sozinho quando o guardado passasse de N minutos: dado mais fresco, mas gasta o orçamento a cada visita.
- **Orçamento esgotado:** o limitador da API espera **até ~3 s** por vaga. Se não abrir, a resposta é um erro específico com o tempo para tentar de novo, e a tela continua mostrando o que já estiver guardado. As alternativas eram falhar na hora (falha demais em pico curto) e esperar até abrir vaga (tela carregando por até 2 minutos).

## Decisão 2: o histórico é paginado

A lista de partidas nunca vem inteira. O histórico carrega uma página pequena (o tamanho exato é decidido junto com a tela) e a próxima só é buscada quando o jogador pede ("carregar mais"). Cada partida da página custa uma chamada ao `matches/{matchId}`, então o tamanho da página é, diretamente, o custo de abrir o perfil.

## Decisão 3: timeline só sob demanda

`matches/{matchId}/timeline` (minuto a minuto: ouro, ordem de itens, eventos) **não** é buscado ao listar o histórico. Só quando o jogador abre o detalhe de uma partida específica e a parte que usa a timeline é exibida.
