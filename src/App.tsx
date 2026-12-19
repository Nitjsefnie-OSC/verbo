import { useEffect, useState } from 'react'
import { Home } from './components/Home'
import { LanguageSetup } from './components/LanguageSetup'
import { LessonPlayer } from './components/LessonPlayer'
import { Profile } from './components/Profile'
import { Review } from './components/Review'
import { TopBar } from './components/TopBar'
import type { MessageKey } from './lib/i18n'
import { useProgress } from './lib/progress'
import { applyTheme } from './lib/theme'
import { useI18n } from './lib/useI18n'
import type { Lesson, SessionMode } from './types'

type Tab = 'learn' | 'review' | 'profile'

interface Session {
  lesson: Lesson
  mode: SessionMode
}

const TABS: { id: Tab; labelKey: MessageKey; icon: string }[] = [
  { id: 'learn', labelKey: 'app.tab.learn', icon: '📚' },
  { id: 'review', labelKey: 'app.tab.review', icon: '🔁' },
  { id: 'profile', labelKey: 'app.tab.profile', icon: '🦜' },
]

export default function App() {
  const { state } = useProgress()
  const { t } = useI18n()
  const [tab, setTab] = useState<Tab>('learn')
  const [session, setSession] = useState<Session | null>(null)

  // Synchronise l'attribut lang du document avec la langue de l'interface.
  useEffect(() => {
    document.documentElement.lang = state.uiLang
  }, [state.uiLang])

  // Applique le thème (préférence utilisateur ou système) et suit les changements
  // de préférence système en direct.
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      applyTheme(state.theme, false)
      return
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => applyTheme(state.theme, media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [state.theme])

  function changeTab(next: Tab) {
    setTab(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!state.onboarded) {
    return (
      <>
        <a className="skip-link" href="#main">
          {t('app.skip')}
        </a>
        <div className="app onboarding-app">
          <TopBar />
          <main className="page" id="main" tabIndex={-1}>
            <LanguageSetup />
          </main>
        </div>
      </>
    )
  }

  if (session) {
    return (
      <>
        <a className="skip-link" href="#main">
          {t('app.skip')}
        </a>
        <LessonPlayer
          lesson={session.lesson}
          mode={session.mode}
          onExit={() => {
            setSession(null)
            window.scrollTo({ top: 0 })
          }}
        />
      </>
    )
  }

  return (
    <>
      <a className="skip-link" href="#main">
        {t('app.skip')}
      </a>
      <div className="app">
        <TopBar />

        {tab === 'learn' && (
          <Home
            onStart={(lesson) => setSession({ lesson, mode: 'lesson' })}
            onGoReview={() => changeTab('review')}
          />
        )}

        {tab === 'review' && (
          <Review onStart={(lesson) => setSession({ lesson, mode: 'review' })} />
        )}

        {tab === 'profile' && (
          <Profile onStart={(lesson) => setSession({ lesson, mode: 'lesson' })} />
        )}

        <nav className="tabbar" aria-label={t('app.nav')}>
          {TABS.map((item) => (
            <button
              key={item.id}
              className={`tab ${tab === item.id ? 'active' : ''}`}
              onClick={() => changeTab(item.id)}
              aria-current={tab === item.id ? 'page' : undefined}
            >
              <span className="tab-icon" aria-hidden="true">
                {item.icon}
              </span>
              {t(item.labelKey)}
            </button>
          ))}
        </nav>
      </div>
    </>
  )
}
