export function todayKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDays(key: string, days: number): string {
  const [year, month, day] = key.split('-').map(Number)
  const date = new Date(year, month - 1, day + days)
  return todayKey(date)
}

function parseKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function formatDate(key: string, locale = 'fr-FR'): string {
  return parseKey(key).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'long',
  })
}

/** Jour de la semaine abrégé (ex. « lun. » / « Mon ») pour les graphiques. */
export function weekdayShort(key: string, locale = 'fr-FR'): string {
  return parseKey(key).toLocaleDateString(locale, { weekday: 'short' })
}
