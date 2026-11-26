import { useSyncExternalStore } from 'react'

export type ColorScheme = 'light' | 'dark' | 'auto'

export const colorSchemeStorageKey = 'app-color-scheme'

const listeners = new Set<() => void>()
const systemDark = window.matchMedia('(prefers-color-scheme: dark)')

function readStored(): ColorScheme {
  try {
    const stored = localStorage.getItem(colorSchemeStorageKey)
    return stored === 'light' || stored === 'auto' ? stored : 'dark'
  } catch {
    return 'dark'
  }
}

let current: ColorScheme = readStored()

function resolve(scheme: ColorScheme): 'light' | 'dark' {
  if (scheme !== 'auto') return scheme
  return systemDark.matches ? 'dark' : 'light'
}

function notify() {
  document.documentElement.classList.toggle('dark', resolve(current) === 'dark')
  listeners.forEach((listener) => listener())
}

systemDark.addEventListener('change', () => {
  if (current === 'auto') notify()
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function readCurrent() {
  return current
}

function readResolved() {
  return resolve(current)
}

export function setColorScheme(scheme: ColorScheme) {
  current = scheme
  try {
    localStorage.setItem(colorSchemeStorageKey, scheme)
  } catch {
    notify()
    return
  }
  notify()
}

export function useColorScheme() {
  const colorScheme = useSyncExternalStore(subscribe, readCurrent)
  const resolvedColorScheme = useSyncExternalStore(subscribe, readResolved)

  return { colorScheme, resolvedColorScheme, setColorScheme }
}
