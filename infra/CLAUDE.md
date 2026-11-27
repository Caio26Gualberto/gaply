# CLAUDE.md — Infraestrutura (produção)

Produção do Gaply, decidida pelo dono em 2026-11-27: **API numa instância Lightsail** e **site no Amplify**, tudo descrito em Terraform, com o DNS na Cloudflare (`gaply.online`).

🔴 **Conta AWS: só a pessoal, `992382691552`, perfil `pessoal`.** O perfil `default` desta máquina é a conta do trabalho (`247001415684`) e não pode ser usado para nada do Gaply. Os providers travam isso com `profile` e `allowed_account_ids`: com outra credencial, o Terraform se recusa antes de criar qualquer coisa. Sessão vencida: `aws login --profile pessoal`.

🔴 **Nada é provisionado sem aprovação explícita e separada do dono** (`CLAUDE.md` da raiz). `terraform plan` pode rodar; `apply` e `destroy`, só com o "sim" dele para aquela execução.

## Mapa

| Pasta | O que é |
|---|---|
| `bootstrap/` | O bucket S3 do estado do Terraform (`gaply-tfstate-992382691552`, privado, criptografado, com versões). Roda uma vez, com estado local fora do Git. |
| `main/` | A infraestrutura: Lightsail (instância, IP fixo, portas, chave SSH, snapshot diário), Amplify (app, branch `main`, domínio) e os registros DNS na Cloudflare. Estado no S3, com trava por arquivo (`use_lockfile`). |
| `server/` | O que roda na instância: `docker-compose.yml` (Postgres, API e Caddy), `Caddyfile` (HTTPS automático para `api.gaply.online`) e `release.sh` (o passo final do deploy). O workflow de deploy copia estes arquivos a cada versão; a instância não guarda cópia própria. |

## Como as peças se ligam

- **Site:** o Amplify faz o build de `frontend/` a cada push na `main` (`appRoot: frontend`, Node 24) com `VITE_API_BASE_URL=https://api.gaply.online` e serve em `gaply.online` e `www.gaply.online`. Rotas do React caem no `index.html` pela regra de SPA.
- **API:** `.github/workflows/deploy.yml` roda depois do `ci` verde na `main` (ou manual). Ele:
  1. gera o migration bundle do EF para Linux;
  2. publica a imagem em `ghcr.io/caio26gualberto/gaply-api` (com o SHA e `latest`);
  3. monta o `.env` a partir dos secrets do GitHub e copia tudo para `/opt/gaply`;
  4. roda `release.sh`, que sobe o Postgres, aplica as migrations e troca a API.
- **Migrations em produção:** pelo bundle, antes da API nova subir. `Database:MigrateOnStartup` continua `false` em produção, como manda o `CLAUDE.md` da API.
- **HTTPS da API:** Caddy com certificado do Let's Encrypt. O registro `api` na Cloudflare fica **sem proxy** (nuvem cinza), para o Let's Encrypt validar direto. Os registros do Amplify também ficam sem proxy.
- **Banco:** Postgres 18 em container na própria instância, exposto só em `127.0.0.1`. Backup = snapshot automático diário da instância (06:00 UTC). O banco é quase todo cache da Riot; perder um dia não é grave (decisão do dono).
- **Segredos:** nunca no Terraform nem no Git. Ficam nos secrets do GitHub (ambiente `production`) e chegam ao servidor só no `.env` (`chmod 600`). O token do GHCR passa ao servidor pela entrada padrão, nunca pela linha de comando.

## Primeira subida (passo a passo)

1. Chave SSH do deploy: `ssh-keygen -t ed25519 -f ~/.ssh/gaply_deploy -N ""`.
2. Estado: `terraform -chdir=infra/bootstrap init` e `terraform -chdir=infra/bootstrap apply` (**aprovação do dono**).
3. Tokens no arquivo `infra/main/secrets.auto.tfvars`, fora do Git (modelo em `secrets.auto.tfvars.example`). O dono cria esse arquivo no editor; o token não passa pelo chat nem por linha de comando.
   - `cloudflare_api_token`: token com "Zone: DNS: Edit" só da zona `gaply.online`. Não fica no estado.
   - `amplify_github_token`: só é usado para **criar** o app. Criar pelo Terraform com token cai no modo antigo do Amplify, que exige um token com `repo` e `admin:repo_hook` (um token só com `read:packages` dá 404 nos webhooks). Logo depois, migre o app para o GitHub App pelo console ("Start migration", só o repositório `gaply`) e **revogue o token**. É assim que os outros apps do dono funcionam, sem token amplo. O valor antigo fica no estado do Terraform (S3 criptografado), sem uso depois de revogado.
   - `export` com `!` no Claude Code não serve: cada comando abre um shell novo, e o comando aparece inteiro no histórico da sessão.
4. `terraform -chdir=infra/main init`, depois `plan`; revisar; `apply` (**aprovação do dono**).
5. Secrets do GitHub (ambiente `production`): `LIGHTSAIL_SSH_KEY` (o conteúdo de `~/.ssh/gaply_deploy`), `LIGHTSAIL_HOST` (saída `api_ip`), `POSTGRES_PASSWORD` e `JWT_SECRET` (ex.: `openssl rand -hex 32`), `RIOT_API_KEY`. Variável do repositório: `DEPLOY_ENABLED=true`.
6. Primeiro deploy: `gh workflow run deploy.yml`.

## Rotina

- **Chave da Riot (a de desenvolvimento vence a cada 24 h):** `gh secret set RIOT_API_KEY --env production` e `gh workflow run deploy.yml`. O deploy refaz o `.env` e reinicia a API; as migrations não fazem nada se não houver novas.
- **Versão nova:** push na `main`; o site e a API se publicam sozinhos depois do `ci` verde.
- **Desligar o deploy automático:** `DEPLOY_ENABLED=false`.

## Armadilhas conhecidas

- **O `user_data` da Lightsail roda com `/bin/sh`, não com `bash`.** A Lightsail junta o script dela (que começa com `#!/bin/sh`) ao nosso, e o `#!/bin/bash` da nossa primeira linha é ignorado. Na primeira subida (2026-11-27), o `set -o pipefail` parou o script no começo, e a instância ficou sem Docker. `user-data.sh` tem que ser POSIX `sh` (`set -eu`); para conferir, rode `sh -n user-data.sh` num container Ubuntu. Mudar o script recria a instância (a Lightsail só o roda na criação); o IP fixo continua o mesmo.
- **O token do Amplify precisa administrar webhooks.** Com um token clássico só com `read:packages`, o `CreateApp` falhou com 404 ao listar os webhooks do repositório. Clássico: `repo` e `admin:repo_hook`. Fine-grained: Contents leitura e Webhooks leitura e escrita, só no repositório `gaply`.

- **Gerar o bundle exige uma connection string, mesmo sem banco.** O EF monta o `AppDbContext` para ler o modelo, e o factory recusa a falta de `ConnectionStrings:DefaultConnection`. Na máquina do dono ela vem do `appsettings.Development.json`; no CI não existe, e o primeiro deploy (2026-11-27) falhou aí. O workflow passa um valor de mentira só nesse passo; o bundle não se conecta ao gerar.
- **O Amplify migrou para o GitHub App** (pedido do console, 2026-11-27). O `access_token` só serve na criação do app: o Terraform o ignora depois (`ignore_changes`), senão um `apply` desfaria a migração. Depois da migração, o token pessoal pode ser revogado.
- **`--target-runtime`, não `--runtime`.** No `dotnet ef migrations bundle`, `--runtime linux-x64` gera um executável **Windows** quando o comando roda no Windows (começa com `MZ`); quem escolhe o sistema do bundle é `--target-runtime`. Antes, `dotnet restore --runtime linux-x64`. Verificado em 2026-11-27 rodando o bundle num container Linux contra um banco descartável.
- **O `AppDbContextFactory` procurava `../Gaply.Api` sempre.** Fora da pasta do projeto (no bundle, no servidor) isso dava `NullReferenceException`. Agora cai na pasta atual, e a conexão vem de `ConnectionStrings__DefaultConnection`.
- **Montar pasta do Windows num `docker run`** falhou no Docker Desktop desta máquina (`UtilBindVsockAnyPort`). Para testar um binário Linux, copie-o para uma imagem com `docker build`.
- **`og:image`** no `index.html` ainda é relativo; trocar pelo endereço completo depois que o domínio estiver no ar (ver `frontend/CLAUDE.md`).
