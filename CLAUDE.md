# CLAUDE.md — Gaply (monorepo)

## Sobre este projeto

**Gaply** é uma plataforma de estatísticas de League of Legends construída sobre a API da Riot: busca de jogador por Riot ID, perfil com ranque, histórico de partidas e partida ao vivo.

**Para quem:** jogadores (cliente final). O núcleo é público e funciona sem login; a conta é opcional e serve para extras.

**O que não é:** não cobre outros jogos da Riot (TFT, Valorant, LoR, Wild Rift), não tem tier list nem builds agregadas, não é app de overlay no jogo e não tem recurso pago.

**Fase atual:** esqueleto criado. O projeto usa a chave de desenvolvimento da Riot, que tem acesso e rate limit reduzidos; o objetivo imediato é um mínimo funcionando (busca, perfil, histórico, partida ao vivo) para pedir a chave de produção. O nome não usa marcas da Riot de propósito: a política dela para produtos de terceiros exige isso.

## Mapa

| Pasta | Projeto | Stack | Leia primeiro |
|---|---|---|---|
| `api/` | API | .NET 10 · EF Core · Identity + JWT · Hangfire | `api/CLAUDE.md` |
| `frontend/` | Site | Vite · React 19 · TypeScript · shadcn/ui + Tailwind v4 | `frontend/CLAUDE.md` |
| `infra/` | Produção (Lightsail + Amplify + DNS na Cloudflare) | Terraform · Docker Compose · Caddy | `infra/CLAUDE.md` |
| `.github/workflows/` | CI (`ci.yml`, com o check `ci-ok`) e deploy da API (`deploy.yml`) | GitHub Actions | este arquivo e `infra/CLAUDE.md` |

Ordem de trabalho: **api → frontend**. O frontend espelha codes e permissões da API; a API não sabe que ele existe.

Os `CLAUDE.md` de cada projeto são **convenção** (como codar); `<projeto>/.claude/rules/` são **decisões** (o porquê, carregadas pelo `paths:` quando o agente toca os arquivos). Se o projeto tiver `docs/specs/`, elas dizem o **comportamento** de cada funcionalidade. Não confunda.

## Contratos entre projetos

- **Envelope** `{ isSuccess, code, message, data }` (camelCase). `code` é SCREAMING_SNAKE, estável e específico; é a chave de i18n nos clientes. Code novo na API → espelhado em `frontend/src/api/api-codes.ts` + `api.json` dos dois idiomas, no mesmo commit, quando o frontend o exibe.
- **Permissões** `Area.Recurso.Acao`: catálogo na API (`PermissionCatalog`), espelho em `frontend/src/auth/permissions.ts`, string idêntica. Gate do front é UX; segurança é a policy do endpoint.
- **API da Riot**: só a `api/` fala com a Riot. A chave fica em configuração do servidor e nunca chega ao frontend nem ao Git.
- **Políticas da Riot**: toda funcionalidade nova passa por `api/.claude/rules/politicas-riot.md` antes de ir para o dono (sem MMR ou elo estimado, sem rótulo negativo de jogador, sem recurso pago, só API oficial e Data Dragon). Descumprir pode render revogação definitiva do acesso à API.

## Decisões fechadas que não se reabrem sem o dono

- Nome do projeto: `Gaply` (`gaply` no que pede minúsculo), sem marcas da Riot no nome (2026-11-26).
- Escopo: estatísticas de League of Legends pela API da Riot (busca de jogador, perfil, histórico, partida ao vivo), para jogadores, com o núcleo público sem login e conta opcional (2026-11-26).
- Fora do escopo: outros jogos da Riot, tier list e builds agregadas, app de overlay no jogo e recursos pagos (2026-11-26).
- Templates: só `api/` e `frontend/`; sem desktop, mobile e Atalog (2026-11-26).
- Frontend com shadcn/ui + Tailwind: site público com marca própria e visual sob medida (2026-11-26).
- Idiomas: pt-BR (padrão) e en-US (2026-11-26).
- Fuso do produto: `America/Sao_Paulo`; o banco continua em UTC (2026-11-26).
- Dono no GitHub: `Caio26Gualberto` (2026-11-26).

## Como o agente trabalha aqui

1. Antes de qualquer task: ler este arquivo, o `CLAUDE.md` do projeto tocado e a rule do domínio.
2. Decisão de produto, marca, cor, layout, lib de UI ou comportamento **não** se preenche com preferência própria: pergunta-se ao dono, com alternativas e recomendação, e espera-se a decisão. Silêncio não é aprovação.
3. Não provisionar infraestrutura nem publicar nada sem aprovação explícita e separada.
4. Verificação é por execução real, com o roteiro da rule ou da spec. Doc e código vão no mesmo commit.
5. Divergência entre doc e código se registra (em "Armadilhas conhecidas" do projeto), não se apaga.
6. Push e PR seguem a skill `abrir-pr` (`.claude/skills/abrir-pr/SKILL.md`), que chama o subagente `revisor` (`.claude/agents/revisor.md`, só leitura, veredito APROVADO/BLOQUEADO) antes de subir. A `main` é protegida por ruleset: só o dono (`Caio26Gualberto`) faz push direto; todo o resto entra por PR, com `ci-ok` verde e aprovação do dono, merge por squash.
7. A fonte da verdade das skills e subagentes é `.claude/skills/` e `.claude/agents/`. Para outras ferramentas (Cursor, Codex), `.agents/` tem uma cópia fina de cada um que aponta para a do `.claude/`, e o `AGENTS.md` aponta para elas. Skill ou agente novo ou alterado: atualizar as duas cópias (a fina só muda se o nome ou a descrição mudar).
8. **Um assunto por branch.** Quem não é o dono trabalha sempre numa branch própria do assunto, nunca na `main`. Pedido sem relação com o assunto da branch atual: avise, commite o pendente e crie uma branch nova a partir da `main` atualizada (`git fetch origin && git switch -c <tipo>/<assunto> origin/main`). Se o pedido novo depende da branch atual, pergunte se entra nela ou espera o merge.

## Hierarquia de regras

1. Rule do domínio (`<projeto>/.claude/rules/*.md`).
2. `CLAUDE.md` do projeto.
3. Este arquivo.
4. Spec (para comportamento), se o projeto tiver.
5. Convenção do framework.

Uma rule que contradiz o `CLAUDE.md` do projeto diz por quê; se não diz, está errada.

## Ambientes

Development (local) e Production. Segredos só em `appsettings.Development.json` e `.env` (fora do Git) e nas variáveis do ambiente de produção.

Production (2026-11-27): API numa instância Lightsail em `sa-east-1` (`api.gaply.online`), site no Amplify (`gaply.online`), DNS na Cloudflare, tudo em Terraform na conta AWS pessoal **992382691552** (perfil `pessoal`; o `default` desta máquina é a conta do trabalho e não se usa). Ver `infra/CLAUDE.md`.
