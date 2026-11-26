---
paths:
  - "**/pages/items/**"
---

# Decisões — Itens (a tela de referência)

`pages/items` existe para ser copiada. Lista paginada com busca, status e período; arquivar e excluir por capacidade. Quando a primeira tela real nascer, copie a estrutura e apague esta pasta, o namespace `items.json`, a seção do `nav-config` e esta rule.

## A tela não sabe nada do envelope

`services/items-service.ts` fala com `/api/admin/items` pelo `base-service` e devolve `PagedResult<ItemDto>`. `hooks/use-items-page.ts` guarda página, tamanho, filtros e `loading`; erro vira `emptyPage` — o toast já saiu da camada de API. `index.tsx` só renderiza: colunas, filtros, ações.

## Filtro reseta a página; ação refetcha

`changeSearch`/`changeStatus`/`changeFrom`/`changeTo`/`changePageSize` fazem `setPage(1)` antes de mudar o valor. `archive`/`remove` chamam o service e incrementam `version`, que está nas dependências do `useEffect` — a lista volta do servidor, nunca é editada localmente. O `busy` desabilita os botões enquanto uma ação está em voo.

## Cada ação com a sua capacidade

Arquivar aparece com `Items.Edit`; excluir com `Items.Delete`; a tela inteira exige `Items.View` no `nav-config`. Arquivar fica **desabilitado** (não escondido) quando o item já está arquivado — a pessoa precisa ver que a ação existe. Excluir é `danger` e passa por `useAppConfirm`.

## Status vive em `item-status.ts`

`ItemStatus` espelha o enum do backend **por índice** (`Draft = 0`, `Active = 1`, `Archived = 2`); valor novo no backend entra **no fim**, nos dois lados. `Record<ItemStatusValue, …>` é exaustivo de propósito: status novo sem rótulo é erro de compilação, não célula vazia. `formatDate`/`formatDateTime` moram aqui porque a tela é a única dona; quando uma segunda seção precisar, a segunda importa daqui.

## Roteiro de verificação

1. Login `admin@gaply.local` → menu mostra "Itens" com arquivar e excluir.
2. Digitar na busca → a página volta para 1 e a lista filtra depois de ~350ms.
3. Arquivar um item ativo → toast `Item arquivado`, badge muda para "Arquivado", botão de arquivar desabilita.
4. Excluir → confirmação vermelha → toast `Item excluído`, linha some.
5. Trocar o idioma para inglês no menu da conta → títulos, colunas, status e datas mudam; trocar o tema → nada fica ilegível.
6. `grep` de acentuação fora de `src/i18n` e de hex fora de `src/theme` vazios; `npm run lint` e `npm run typecheck` limpos.
