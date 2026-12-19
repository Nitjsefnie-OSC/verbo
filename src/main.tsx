import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { ProgressProvider } from './lib/progress'
import { STORAGE_KEY } from './lib/storage'
import { applyTheme } from './lib/theme'
import type { ThemePreference } from './types'
import './styles.css'

// Applique le thème avant le premier rendu pour éviter un flash clair/sombre.
try {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw) {
    const parsed = JSON.parse(raw) as { theme?: unknown }
    const theme: ThemePreference =
      parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system'
        ? parsed.theme
        : 'system'
    const systemDark =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    applyTheme(theme, systemDark)
  }
} catch {
  // Stockage illisible : le thème système par défaut s'appliquera via React.
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProgressProvider>
      <App />
    </ProgressProvider>
  </StrictMode>,
)

// PWA : service worker uniquement en HTTP(S) hors coque native. Dans Electron
// (app://) et Capacitor (https://localhost), les fichiers sont déjà embarqués :
// un service worker n'apporterait rien et pourrait figer une ancienne version.
const isNativeShell = 'Capacitor' in window

if (
  import.meta.env.PROD &&
  'serviceWorker' in navigator &&
  window.location.protocol.startsWith('http') &&
  !isNativeShell
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Le mode hors-ligne est un bonus : son échec ne doit pas bloquer l'app.
    })
  })
}
