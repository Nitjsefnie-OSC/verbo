import { useState, type FormEvent } from 'react'
import { LANGUAGES, languageName } from '../data/languages'
import { useProgress } from '../lib/progress'
import { useI18n } from '../lib/useI18n'

interface LanguageSetupProps {
  compact?: boolean
}

export function LanguageSetup({ compact = false }: LanguageSetupProps) {
  const { state, setLanguages } = useProgress()
  const { lang, t } = useI18n()
  const [native, setNative] = useState(state.nativeLang)
  const [target, setTarget] = useState(state.targetLang)

  const same = native === target
  const changed = native !== state.nativeLang || target !== state.targetLang

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!same) setLanguages(native, target)
  }

  return (
    <form className={`language-setup ${compact ? 'compact' : ''}`} onSubmit={submit}>
      {!compact && (
        <>
          <span className="language-emoji" aria-hidden="true">
            🌍
          </span>
          <h1>{t('language.title')}</h1>
          <p className="language-lede">{t('language.lede')}</p>
        </>
      )}

      <div className="language-grid">
        <label className="language-field">
          <span>{t('language.iSpeak')}</span>
          <select value={native} onChange={(event) => setNative(event.target.value)}>
            {LANGUAGES.map((language) => (
              <option key={language.code} value={language.code}>
                {languageName(language.code, lang)} — {language.nativeName}
              </option>
            ))}
          </select>
        </label>

        <span className="language-arrow" aria-hidden="true">
          →
        </span>

        <label className="language-field">
          <span>{t('language.iLearn')}</span>
          <select value={target} onChange={(event) => setTarget(event.target.value)}>
            {LANGUAGES.filter((language) => language.code !== native).map((language) => (
              <option key={language.code} value={language.code}>
                {languageName(language.code, lang)} — {language.nativeName}
              </option>
            ))}
          </select>
        </label>
      </div>

      {same && (
        <p className="form-error" role="alert">
          {t('language.error')}
        </p>
      )}

      <button className="btn btn-primary" type="submit" disabled={same || (compact && !changed)}>
        {compact
          ? changed
            ? t('language.change')
            : t('language.current')
          : t('language.start')}
      </button>

      <p className="language-note">{t('language.note')}</p>
    </form>
  )
}
