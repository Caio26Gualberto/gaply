import { apiGet } from '../../../api/base-service'

export type ItemDetailDto = {
  id: number
  name: string
  gold: number
  stats: string[]
  effect: string
  recipeGold: number
  sellGold: number
  purchasable: boolean
  tags: string[]
  maps: number[]
}

export type ItemPartDto = {
  id: number
  name: string
  gold: number
  parts: ItemPartDto[]
}

export type ItemRefDto = {
  id: number
  name: string
  gold: number
}

export type ItemPageDto = {
  item: ItemDetailDto
  parts: ItemPartDto[]
  into: ItemRefDto[]
}

export function getItemPage(itemId: number, language: string) {
  return apiGet<ItemPageDto>(`/api/game-data/items/${itemId}/page`, { lang: language }, { toastError: false })
}
