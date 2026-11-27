---
paths:
  - "**/Gaply.Api/RateLimiting/**"
  - "**/Gaply.Api/Program.cs"
  - "**/Gaply.Application/Auth/**"
  - "**/Gaply.Application/Users/**"
---

# Decisões — Abuso: limites de taxa e de volume

Endpoint público sem limite é convite: um único cliente abre milhares de registros, cada chamada a um gateway externo custa dinheiro, e contas vazias são criadas em massa. Nenhuma invasão — só ausência de limite.

## Duas camadas, e as duas são necessárias

**Taxa** (`ApiRateLimiting`) trava o volume por janela de tempo, particionado por `account_id` quando há token e por IP quando não há. **Volume** (regra de negócio no AppService) trava o estado absurdo independentemente do ritmo: um atacante que respeite a janela e distribua IPs ainda não consegue ter mil registros abertos.

Só rate limit não basta porque IP roda barato. Só regra de negócio não basta porque `register` e `login` não têm conta para contar.

## Os números, e por que estes

| Política | Limite | Motivo |
|---|---|---|
| global | 240/min | teto de segurança; uso normal não chega perto |
| `register` | 5/h por IP | cadastro é evento raro por pessoa; 5 cobre família e rede compartilhada |
| `login` | 10/5min por IP | erro de senha acontece; script de força bruta não |
| `refresh-token` | 30/5min por IP | grava/revoga linha a cada chamada |
| `item-create` | 20/h por usuário | exemplo de escrita que cria linha nova sem limite natural |
| `player-lookup` | 30/5min por IP | busca de jogador: no cache não custa nada, mas Riot ID novo ou errado gasta de 1 a 3 chamadas do orçamento da Riot, que é de todos |
| `player-history` | 60/5min por IP | página do histórico e resumo; cada partida nunca vista custa 1 chamada à Riot, mas a lista é guardada e a segunda visita sai de graça |
| `champion-rotation` | 60/5min por IP | rotação grátis da home; guardada 6 h, quase nunca chega à Riot |
| `match-detail` | 60/5min por IP | elo dos 10 jogadores e timeline ao abrir um detalhe; até 9 chamadas na primeira abertura |
| `player-suggest` | 120/min por IP | sugestões enquanto a pessoa digita; só consulta o banco, sem chamar a Riot |
| `game-data` | 300/min por IP | dica de item ao passar o mouse; só lê a memória da API |
| `ranking` | 60/5min por IP | ranking de Challenger e Grão-Mestre; os ladders ficam guardados 15 min, então quase nunca chega à Riot |
| `server-status` | 120/min por IP | página de status e faixa de alerta (que pede a cada troca de servidor na navegação); só lê o banco, guardado 1 min |
| `player-refresh` | 10/5min por IP | cada atualização custa 3 chamadas à Riot; a espera de 2 min por jogador (`api-riot.md`) já segura o mesmo jogador, esta trava a pessoa que atualiza vários |

Endpoint novo que **cria**, **envia** ou **chama fora** nasce com política própria e uma linha nesta tabela. Os números são ponto de partida; o projeto ajusta e registra o porquê.

## O rejeitado responde no envelope, não em texto solto

`OnRejected` escreve `ApiResponse` com `TOO_MANY_REQUESTS` via `EnvelopeJson` (camelCase) e loga `RATE_LIMIT_REJECTED`. Um 429 com corpo vazio ou PascalCase cai no fallback genérico do cliente — a pessoa vê "erro inesperado" e tenta de novo, o contrário do que o limite quer. Ver `observabilidade.md`.
