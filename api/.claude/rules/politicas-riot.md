---
paths:
  - "**/Gaply.Application/**"
  - "**/Gaply.Api/Controllers/**"
  - "**/frontend/src/pages/**"
  - "**/infra/**"
---

# Decisões — Políticas da Riot para produtos de terceiros

Resumo das **General Policies** e das **Tournaments API Policies** do portal da Riot (developer.riotgames.com), colado pelo dono em 2026-11-27 para consulta antes de planejar funcionalidades. O resumo é nosso; o texto oficial, os Termos de Uso e o "Legal Jibber Jabber" do portal continuam valendo e prevalecem. **Descumprir pode render revogação definitiva do acesso à API.** O objetivo declarado da Riot é enriquecer a comunidade e a experiência do jogador.

🔴 **Funcionalidade nova passa por esta lista antes de ir para o dono.** Se cair numa área cinzenta, a Riot pede que a dúvida vá como *App Note* na aplicação do produto, com a descrição e o objetivo, antes de construir.

## O que é proibido

| Regra | O que significa para o Gaply |
|---|---|
| Violar a lei | — |
| Usar logos oficiais da Riot ou do LoL | Arte do jogo pode (campeões, itens, emblemas de elo); **logo não**. A marca do Gaply é própria. |
| Dizer ou sugerir parceria ou aprovação da Riot | Nenhum texto como "oficial", "parceiro" ou "aprovado pela Riot". |
| Expor a chave da API | Só a `api/` fala com a Riot; a chave nunca chega ao navegador nem ao Git. |
| Rodar projeto aberto à comunidade com chave de desenvolvimento ou provisória | Essas chaves servem para um protótipo que a Riot revisa **antes** de o projeto ficar público. Ver "Situação atual". |
| Usar uma chave de produção para vários projetos | Cada projeto pede e é revisado separadamente. |
| Comprometer a integridade do jogo ou dar vantagem injusta | Nada que ajude durante a partida além do que a própria Riot expõe (o "ao vivo" usa o spectator oficial). |
| Cobrar pelo app ou dar acesso exclusivo, total ou parcial | Bate com a decisão do dono de não ter recurso pago. Conta opcional não pode desbloquear dado ou funcionalidade. |
| **Envergonhar jogadores** por qualquer métrica, inclusive desempenho recente | Pode **honrar** (destaque, conquistas); não pode rotular negativamente ("pior jogador", "inter", "carregado", nota ruim exposta). |
| Criar canal alternativo para denunciar ou avaliar jogadores | Sem denúncia, nota ou avaliação de jogador. |
| Criar alternativa ao ranking oficial | **Sem calculadora de MMR ou elo**, sem "elo estimado" ou ranking próprio que concorra com as filas ranqueadas. O ranking do Gaply mostra o ladder oficial, sem recalcular. |
| Conectar em sistemas do LoL fora das ferramentas de terceiros (ex.: chat) | Nada de chat, cliente (LCU) ou sistema não documentado. |
| Tirar dados de endpoints não documentados ou de fontes fora da API e das ferramentas documentadas | Só API oficial e Data Dragon. CommunityDragon já está fora do Gaply (`frontend/.claude/rules/site-publico.md`). |
| Imitar a identidade visual nativa do LoL ou da Riot, dentro ou fora do jogo | A direção visual "Arena" é própria; não copiar telas, molduras ou componentes do cliente. |

## O que a Riot incentiva (não é obrigatório)

Ideias diferentes; formas de conectar jogadores com amigos; formas de o jogador **avaliar e melhorar o próprio jogo**; uso da arte do jogo (sem logos).

## Tournaments API

Fora do escopo do Gaply hoje (a chave nem libera, só o stub). Se um dia entrar, as regras são mais duras que as gerais:
1. Matchmaking justo e equilibrado, responsabilidade do projeto.
2. Tudo gratuito para todos os participantes.
3. Mínimo de 20 participantes ativos por torneio.
4. Formato tradicional (eliminação, todos contra todos); proibido desafio direto ou ladder.
5. Nada de aposta ou dinheiro, além de uma taxa de inscrição simbólica.
6. Moeda própria com valor monetário é proibida; inscrição em moeda oficial, distribuída aos vencedores por colocação.
7. A API não serve para criar lobbies avulsos de uma partida.

## Situação atual (2026-11-27)

- **Chave de desenvolvimento no `gaply.online`.** A política proíbe chave de desenvolvimento em projeto aberto à comunidade; ela serve para o protótipo que a Riot revisa. O site está no ar **sem divulgação**, para a revisão do pedido da chave de produção (decisão do dono). Até a aprovação, não divulgar o site.
- Pedido escolhido: **Production API Key**, porque o produto é público e precisa de limite maior. A Personal API Key é para o próprio desenvolvedor ou uma comunidade pequena e não tem aumento de limite.
- O que já está alinhado: nome sem marca da Riot; aviso legal no rodapé; sem recurso pago; chave só no servidor; só API oficial e Data Dragon; ranking = ladder oficial; sem rótulos negativos para jogadores.

## Funcionalidades que esbarram nas regras (consultar antes)

- Elo estimado, MMR, "elo real" ou previsão de PDL → proibido.
- Notas, rótulos ou listas que exponham negativamente um jogador → proibido. Conquistas e destaques positivos → permitido.
- Qualquer coisa paga, assinatura ou benefício só para quem tem conta → proibido.
- Dados do cliente do jogo, do chat ou de endpoints não documentados → proibido.
- Overlay ou ajuda durante a partida → fora do escopo do dono e arriscado pela regra de vantagem injusta.
- Torneios → só com a Tournaments API e as regras acima.
