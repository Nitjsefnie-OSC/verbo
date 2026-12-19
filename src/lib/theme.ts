import type { ThemePreference } from '../types'

export type ResolvedTheme = 'light' | 'dark'

export function resolveTheme(preference: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (preference === 'system') return systemDark ? 'dark' : 'light'
  return preference
}

/**
 * Applique le thème au document (attribut `data-theme`, color-scheme et couleur
 * de barre du navigateur). Sans effet côté serveur ou dans les tests Node.
 */
export function applyTheme(preference: ThemePreference, systemDark: boolean): void {
  if (typeof document === 'undefined') return
  const resolved = resolveTheme(preference, systemDark)
  const root = document.documentElement
  root.dataset.theme = resolved
  root.style.colorScheme = resolved
  const meta = document.querySelector('meta[name="theme-color"]')
  meta?.setAttribute('content', resolved === 'dark' ? '#0f1117' : '#4f46e5')
}
