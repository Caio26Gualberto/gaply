# Gaply

Estatísticas de League of Legends a partir da API oficial da Riot: busca de jogador por Riot ID, perfil com elo, histórico de partidas e partida ao vivo. O núcleo é público e funciona sem login.

> **Em construção.** Hoje funcionam de verdade a busca de jogador e o cabeçalho do perfil (nome, ícone, nível, elo e o botão "Atualizar"). Histórico, campeões, maestria, partida ao vivo e a página inicial ainda mostram dados de exemplo. O projeto usa a chave de desenvolvimento da Riot até ter a de produção.

## O que tem aqui

| Pasta | O quê | Stack |
|---|---|---|
| `api/` | API: único ponto que fala com a Riot. Guarda a chave, respeita o limite de chamadas e faz cache no banco | .NET 10, EF Core, PostgreSQL, Hangfire |
| `frontend/` | Site público e painel administrativo | Vite, React 19, TypeScript, Tailwind v4, shadcn/ui |
| `.github/workflows/` | CI: build da API, e lint, typecheck e build do site | GitHub Actions |

Imagens de campeão, item, feitiço, runa e ícone de perfil vêm direto do [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon), a CDN pública da Riot. Os emblemas de elo vêm do pacote oficial da Riot e ficam em `frontend/public/ranked/`.

## Rodando localmente

Pré-requisitos: .NET 10 SDK, Node.js 22 ou mais novo, Docker e uma [chave de desenvolvimento da Riot](https://developer.riotgames.com/), que vence a cada 24 horas.

### 1. Banco

```bash
docker run -d --name gaply-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=gaply -p 5437:5432 -v gaply-postgres-data:/var/lib/postgresql postgres:18
```

Depois da primeira vez, basta `docker start gaply-postgres`.

### 2. API

Crie `api/src/Gaply.Api/appsettings.Development.json`. Ele fica fora do Git: nunca commite este arquivo.

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5437;Database=gaply;Username=postgres;Password=postgres"
  },
  "Database": { "Provider": "Postgres", "MigrateOnStartup": true },
  "JWT": { "SecretKey": "<pelo menos 32 caracteres>", "Issuer": "Gaply" },
  "Cors": { "AllowedOrigins": [ "http://localhost:5173" ] },
  "Seed": { "AdminPassword": "<senha do admin local>" },
  "Riot": { "ApiKey": "<sua chave RGAPI-...>" }
}
```

```bash
cd api/src/Gaply.Api
dotnet run
```

A API sobe em `http://localhost:5041` e aplica as migrations sozinha. Sem `Riot:ApiKey` ela sobe mesmo assim, mas toda busca de jogador falha. O painel de jobs fica em `/hangfire` (só fora de produção).

### 3. Site

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

O site abre em `http://localhost:5173`. Busque um jogador por `nome#tag`, escolhendo o servidor. O painel administrativo fica em `/painel`, com o usuário `admin@gaply.local` e a senha de `Seed:AdminPassword`.

## Checagens (as mesmas do CI)

```bash
cd api && dotnet build Gaply.slnx -c Release -warnaserror
cd frontend && npm run lint && npm run typecheck && npm run build
```

## Documentação

As convenções de cada projeto estão no `CLAUDE.md` dele (`api/CLAUDE.md`, `frontend/CLAUDE.md`). As decisões e o motivo de cada uma estão em `<projeto>/.claude/rules/`. Para quem vai mexer com a Riot, o ponto de partida é `api/.claude/rules/api-riot.md`: o que a chave libera, o orçamento de chamadas, o cache e os endpoints.

## Aviso legal

Gaply não é endossado pela Riot Games e não reflete as opiniões da Riot Games nem de ninguém oficialmente envolvido na produção ou gestão das propriedades da Riot Games. Riot Games e todas as propriedades associadas são marcas comerciais ou marcas registradas da Riot Games, Inc.
