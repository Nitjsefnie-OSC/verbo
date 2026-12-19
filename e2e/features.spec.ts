import { expect, test } from '@playwright/test'

// Fonctionnalités v0.2 : statistiques détaillées, succès, import de progression,
// thème sombre, interface anglaise et raccourcis clavier.
// Les tests sèment une progression locale réaliste avant le chargement de l'app.

test.use({ reducedMotion: 'reduce' })

const SEEDED = () =>
  new Promise<void>((resolve) => {
    const KEY = 'verbo.progress.v1'
    if (localStorage.getItem(KEY)) {
      resolve()
      return
    }
    const dateKey = (offset: number) => {
      const date = new Date()
      date.setDate(date.getDate() + offset)
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate(),
      ).padStart(2, '0')}`
    }
    const today = dateKey(0)
    const lessons = {
      'fr-es-a1-l1': {
        accuracy: 0.75,
        bestAccuracy: 0.75,
        attempts: 2,
        completedAt: new Date().toISOString(),
      },
      'fr-es-a1-l2': {
        accuracy: 1,
        bestAccuracy: 1,
        attempts: 1,
        completedAt: new Date().toISOString(),
      },
      'fr-es-a1-l3': {
        accuracy: 0.6,
        bestAccuracy: 0.6,
        attempts: 1,
        completedAt: new Date().toISOString(),
      },
    }
    const cards = {
      'card-a': { ease: 2.5, interval: 7, reps: 15, lapses: 1, due: today },
      'card-b': { ease: 2.5, interval: 3, reps: 10, lapses: 0, due: dateKey(1) },
      'card-c': { ease: 2.5, interval: 2, reps: 5, lapses: 2, due: dateKey(3) },
    }
    const history = {
      [today]: { xp: 30, lessons: 1, reviews: 0, correct: 7, total: 8 },
      [dateKey(-1)]: { xp: 15, lessons: 1, reviews: 0, correct: 8, total: 8 },
      [dateKey(-2)]: { xp: 10, lessons: 0, reviews: 1, correct: 4, total: 5 },
    }
    localStorage.setItem(
      KEY,
      JSON.stringify({
        version: 1,
        xp: 120,
        streak: 3,
        bestStreak: 5,
        lastActiveDate: today,
        dailyGoal: 20,
        dailyXp: 30,
        dailyDate: today,
        lessons,
        cards,
        history,
        sound: true,
        nativeLang: 'fr',
        targetLang: 'es',
        onboarded: true,
      }),
    )
    resolve()
  })

test('profil : statistiques, succès, import, thème et langue', async ({ page }) => {
  await page.addInitScript(SEEDED)
  await page.goto('/')

  await page.getByRole('button', { name: 'Profil' }).click()
  await expect(page.getByRole('heading', { name: 'Ton profil' })).toBeVisible()
  await expect(page.locator('.stats-grid')).toContainText('120')

  // Succès : 11 cartes, dont plusieurs débloquées par la progression semée.
  await expect(page.locator('.achievement')).toHaveCount(11)
  await expect(page.locator('.achievement.earned').first()).toBeVisible()
  await expect(page.locator('.achievement.earned')).toHaveCount(6)

  // Statistiques détaillées : 14 jours d'activité, prévisions sur 7 jours,
  // et les leçons fragiles (moins de 100 %) listées.
  await expect(page.locator('.activity-day')).toHaveCount(14)
  await expect(page.locator('.activity-day.active')).toHaveCount(3)
  await expect(page.locator('.forecast-day')).toHaveCount(7)
  await expect(page.locator('.weak-list')).toContainText('Saluer')
  await expect(page.locator('.weak-list')).toContainText('Faire connaissance')
  await expect(page.locator('.mini-stats strong')).toHaveText(['3', '1', '3', '5'])

  // Import invalide : message d'erreur, progression inchangée.
  const fileInput = page.locator('input[type="file"]')
  await fileInput.setInputFiles({
    name: 'invalide.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{oops'),
  })
  await expect(page.getByRole('alert')).toContainText('Fichier illisible')
  await expect(page.locator('.stats-grid')).toContainText('120')

  // Import valide : une confirmation est demandée avant de remplacer la progression.
  const imported = {
    version: 1,
    xp: 250,
    streak: 2,
    bestStreak: 4,
    dailyGoal: 30,
    lessons: {
      'fr-es-a1-l1': {
        accuracy: 0.9,
        bestAccuracy: 0.9,
        attempts: 1,
        completedAt: new Date().toISOString(),
      },
    },
    cards: {},
    history: {},
    sound: true,
    theme: 'light',
    uiLang: 'fr',
    nativeLang: 'fr',
    targetLang: 'es',
    onboarded: true,
  }
  const validFile = {
    name: 'progression.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(imported)),
  }

  // Refus : la progression reste inchangée et aucun succès n'est annoncé.
  const dialogTypes: string[] = []
  page.once('dialog', (dialog) => {
    dialogTypes.push(dialog.type())
    void dialog.dismiss()
  })
  await fileInput.setInputFiles(validFile)
  await expect.poll(() => dialogTypes).toEqual(['confirm'])
  await expect(page.locator('.stats-grid')).toContainText('120')
  await expect(page.locator('.stats-grid')).not.toContainText('250')
  await expect(page.getByRole('status')).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveCount(0)

  // Acceptation : la progression est remplacée et confirmée.
  page.once('dialog', (dialog) => void dialog.accept())
  await fileInput.setInputFiles(validFile)
  await expect(page.getByRole('status')).toContainText('Progression importée.')
  await expect(page.locator('.stats-grid')).toContainText('250')
  await expect(page.locator('.achievement')).toHaveCount(11)

  // Thème sombre : attribut racine, couleurs calculées et persistance au rechargement.
  await page.getByRole('button', { name: 'Sombre' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect
    .poll(() =>
      page.evaluate(() => getComputedStyle(document.querySelector('.settings-card')!).backgroundColor),
    )
    .toBe('rgb(24, 27, 37)')

  await page.reload()
  await page.getByRole('button', { name: 'Profil' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  // Retour au thème clair puis passage de l'interface en anglais.
  await page.getByRole('button', { name: 'Clair' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect
    .poll(() =>
      page.evaluate(() => getComputedStyle(document.querySelector('.settings-card')!).backgroundColor),
    )
    .toBe('rgb(255, 255, 255)')

  await page.getByRole('button', { name: 'English', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Your profile' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Learn' })).toBeVisible()
  await expect(page.getByText('Detailed statistics')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Dark', exact: true })).toBeVisible()
})

test('raccourcis clavier : 1 pour choisir, Entrée pour vérifier puis continuer', async ({
  page,
}) => {
  await page.goto('/')
  await page.locator('.language-field').first().locator('select').selectOption('fr')
  await page.locator('.language-field').last().locator('select').selectOption('es')
  await page.getByRole('button', { name: 'Commencer' }).click()
  await page.getByRole('button', { name: /Saluer — commencer/i }).click()

  await expect(page.locator('.lesson-counter')).toHaveText('1/8')
  await page.keyboard.press('1')
  await expect(page.locator('.option').first()).toHaveClass(/selected/)
  await page.keyboard.press('Enter')
  await expect(page.locator('.feedback.good')).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('Excellent !')

  // Le bouton Continuer a le focus : Entrée l'active et passe à l'exercice suivant.
  await page.keyboard.press('Enter')
  await expect(page.locator('.lesson-counter')).toHaveText('2/8')
})
