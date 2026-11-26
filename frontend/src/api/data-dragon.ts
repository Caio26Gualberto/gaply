const host = 'https://ddragon.leagueoflegends.com'

let version: string | null = null
let requested = false
const listeners = new Set<() => void>()

function load() {
  if (requested) return
  requested = true

  fetch(`${host}/api/versions.json`)
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
    .then((list: unknown) => {
      if (!Array.isArray(list) || typeof list[0] !== 'string') return
      version = list[0]
      listeners.forEach((listener) => listener())
    })
    .catch(() => {
      requested = false
    })
}

export function subscribeDataDragon(listener: () => void) {
  listeners.add(listener)
  load()
  return () => {
    listeners.delete(listener)
  }
}

export function dataDragonVersion() {
  return version
}

export const dataDragonImage = {
  champion: (patch: string, championKey: string) => `${host}/cdn/${patch}/img/champion/${championKey}.png`,
  item: (patch: string, itemId: number) => `${host}/cdn/${patch}/img/item/${itemId}.png`,
  spell: (patch: string, spellKey: string) => `${host}/cdn/${patch}/img/spell/${spellKey}.png`,
  profileIcon: (patch: string, iconId: number) => `${host}/cdn/${patch}/img/profileicon/${iconId}.png`,
  rune: (iconPath: string) => `${host}/cdn/img/${iconPath}`,
}
