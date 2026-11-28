import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import enAoVivo from './en-US/ao-vivo.json'
import enApi from './en-US/api.json'
import enCommon from './en-US/common.json'
import enDashboard from './en-US/dashboard.json'
import enDefinirSenha from './en-US/definir-senha.json'
import enHome from './en-US/home.json'
import enItemJogo from './en-US/item-jogo.json'
import enItems from './en-US/items.json'
import enJogador from './en-US/jogador.json'
import enLogin from './en-US/login.json'
import enPerfil from './en-US/perfil.json'
import enRanking from './en-US/ranking.json'
import enStatus from './en-US/status.json'
import enTrocarSenha from './en-US/trocar-senha.json'
import ptAoVivo from './pt-BR/ao-vivo.json'
import ptApi from './pt-BR/api.json'
import ptCommon from './pt-BR/common.json'
import ptDashboard from './pt-BR/dashboard.json'
import ptDefinirSenha from './pt-BR/definir-senha.json'
import ptHome from './pt-BR/home.json'
import ptItemJogo from './pt-BR/item-jogo.json'
import ptItems from './pt-BR/items.json'
import ptJogador from './pt-BR/jogador.json'
import ptLogin from './pt-BR/login.json'
import ptPerfil from './pt-BR/perfil.json'
import ptRanking from './pt-BR/ranking.json'
import ptStatus from './pt-BR/status.json'
import ptTrocarSenha from './pt-BR/trocar-senha.json'

export const languages = ['pt-BR', 'en-US'] as const

export type Language = (typeof languages)[number]

export const defaultLanguage: Language = 'pt-BR'

export const languageStorageKey = 'app-language'

const resources = {
  'pt-BR': {
    common: ptCommon,
    api: ptApi,
    login: ptLogin,
    dashboard: ptDashboard,
    items: ptItems,
    perfil: ptPerfil,
    'trocar-senha': ptTrocarSenha,
    'definir-senha': ptDefinirSenha,
    home: ptHome,
    jogador: ptJogador,
    'ao-vivo': ptAoVivo,
    status: ptStatus,
    ranking: ptRanking,
    'item-jogo': ptItemJogo,
  },
  'en-US': {
    common: enCommon,
    api: enApi,
    login: enLogin,
    dashboard: enDashboard,
    items: enItems,
    perfil: enPerfil,
    'trocar-senha': enTrocarSenha,
    'definir-senha': enDefinirSenha,
    home: enHome,
    jogador: enJogador,
    'ao-vivo': enAoVivo,
    status: enStatus,
    ranking: enRanking,
    'item-jogo': enItemJogo,
  },
}

function isLanguage(value: string | null | undefined): value is Language {
  return languages.includes(value as Language)
}

function detectLanguage(): Language {
  try {
    const stored = localStorage.getItem(languageStorageKey)
    if (isLanguage(stored)) return stored
  } catch {
    return defaultLanguage
  }

  const browser = navigator.language
  if (isLanguage(browser)) return browser

  const sameBase = languages.find((language) => language.split('-')[0] === browser.split('-')[0])
  return sameBase ?? defaultLanguage
}

const initialLanguage = detectLanguage()

i18n.use(initReactI18next).init({
  lng: initialLanguage,
  fallbackLng: defaultLanguage,
  defaultNS: 'common',
  ns: Object.keys(resources[defaultLanguage]),
  resources,
  interpolation: { escapeValue: false },
})

document.documentElement.lang = initialLanguage

export function changeLanguage(language: Language) {
  try {
    localStorage.setItem(languageStorageKey, language)
  } catch {
    document.documentElement.lang = language
    void i18n.changeLanguage(language)
    return
  }
  document.documentElement.lang = language
  void i18n.changeLanguage(language)
}

export function currentLanguage(): Language {
  return isLanguage(i18n.language) ? i18n.language : defaultLanguage
}

export function apiMessage(code: string, backendMessage: string): string {
  if (code && i18n.exists(`api:${code}`)) {
    return i18n.t(`api:${code}`)
  }
  if (backendMessage) return backendMessage
  return i18n.t('api:UNKNOWN_ERROR')
}

export default i18n
