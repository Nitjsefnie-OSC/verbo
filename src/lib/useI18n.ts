import { useCallback } from 'react'
import type { MessageKey } from './i18n'
import { translate } from './i18n'
import { useProgress } from './progress'

/** Traduction de l'interface selon la langue choisie dans le profil. */
export function useI18n() {
  const { state } = useProgress()
  const lang = state.uiLang
  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang],
  )
  return { lang, t }
}
