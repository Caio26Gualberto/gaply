---
paths:
  - "**/pages/definir-senha/**"
  - "**/pages/trocar-senha/**"
  - "**/pages/perfil/**"
  - "**/pages/login/**"
---

# Decisões — Conta, login e senha

Ver `../api/.claude/rules/usuarios-e-acesso.md` antes de mexer aqui — a regra é do backend, e a tela só reflete.

## Não existe tela de equipe

O Gaply é um site para o jogador, não um painel: `pages/equipe` (usuários, papéis, auditoria de acesso) foi removida na criação do projeto. Os endpoints de administração continuam na API (`/api/admin/...`), e as capacidades e os codes deles continuam espelhados em `auth/permissions.ts`, `api-codes.ts` e `api.json`. Se um painel de administração for necessário, ele nasce como seção nova, com permissão própria no `nav-config`.

## As duas telas de senha

- **`/definir-senha`** — primeiro acesso de quem entrou por convite. Pede só a senha nova, **sem a atual**, e vive **fora do shell**: rota irmã de `/login` no `app.tsx`, com `RequireAuth` mas sem moldura. Quem ainda não tem senha própria não deve ver menus.
- **`/trocar-senha`** — troca voluntária, dentro do shell, alcançada por `/perfil`. **Exige a senha atual.**

`RequireAuth` redireciona para `initialPasswordPath` sempre que `user.isNeededChangePassword` estiver ligado. Os caminhos moram em `auth/routes.ts` — módulo sem JSX, para o `require-auth` não importar o `nav-config` inteiro.

🔴 **Os dois services salvam os tokens que a resposta devolve.** O backend emite um par novo sem o claim `password_change_required`; sem gravá-los, a pessoa trocaria a senha e continuaria tomando `403` por até 15 minutos. Depois, `refreshUser()` limpa a flag e o redirect para.

## Formulários

Os quatro formulários (login, definir senha, trocar senha, perfil) usam `react-hook-form` com `AppTextField`/`AppPasswordField`. A validação é uma função `validate` por campo, que devolve `true` ou a mensagem já traduzida; a regra de confirmação compara com `values.newPassword`, o segundo argumento do `validate`. Erro de API não vira erro de campo: o toast sai da camada de API e o formulário só limpa o que precisa (`form.reset()` ou o campo da senha atual).

## Contas de desenvolvimento

O seed da API cria `admin@gaply.local` (Admin), senha em `Seed:AdminPassword`, só fora de produção. Enquanto o gate de `Admin.Access` existir (ver "Armadilhas conhecidas" do `CLAUDE.md`), é a única conta que entra no site.

## Roteiro de verificação

1. Abrir `/painel` sem sessão → redireciona para `/login`. (`/` é a home pública: não redireciona.)
2. Enviar o login vazio → "Informe um e-mail válido" e "A senha deve ter ao menos 6 caracteres" abaixo dos campos, sem request.
3. Senha errada → toast `E-mail ou senha inválidos`, formulário continua na tela.
4. Login com a conta do seed → entra no painel (`/painel`); o menu da conta mostra nome e papel.
5. `/perfil` → trocar o nome → toast `Perfil atualizado` e o nome muda na sidebar.
6. `/trocar-senha` com a nova igual à atual → erro no campo; com confirmação diferente → "As senhas não conferem".
7. "Sair" no menu da conta → volta para `/login`.
