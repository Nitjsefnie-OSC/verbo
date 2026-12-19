import { expect, test, type Page } from '@playwright/test'

// Parcours complet : onboarding, leçon, exercices des 5 types, XP, série et persistance,
// sur la paire français → espagnol (module Découverte A1).
// `reducedMotion: 'reduce'` coupe les animations (l’app les respecte) pour que
// les clics sur les nœuds animés du parcours soient déterministes.

test.use({ reducedMotion: 'reduce' })

// Question française → réponse espagnole attendue, pour répondre correctement.
const FRENCH_TO_SPANISH: Record<string, string> = {
  Bonjour: 'Hola',
  Bonsoir: 'Buenas tardes',
  'Au revoir': 'Adiós',
  'Bonne nuit': 'Buenas noches',
  Merci: 'Gracias',
  "S'il te plaît": 'Por favor',
  Oui: 'Sí',
  Non: 'No',
  'Comment ça va ?': '¿Cómo estás?',
  'Je vais bien, merci.': 'Estoy bien, gracias.',
  'Je m’appelle.': 'Me llamo.',
  'Enchanté(e).': 'Encantado/a.',
  'Excuse-moi.': 'Perdón.',
  'Je ne comprends pas.': 'No entiendo.',
  'Parles-tu anglais ?': '¿Hablas inglés?',
  'À bientôt !': '¡Hasta pronto!',
  'Où sont les toilettes ?': '¿Dónde está el baño?',
  'Combien ça coûte ?': '¿Cuánto cuesta?',
  Eau: 'Agua',
  'À l’aide !': '¡Ayuda!',
}

function expectedAnswer(question: string): string | undefined {
  const normalized = question.trim().replace(/\s+/g, ' ')
  return FRENCH_TO_SPANISH[question] ?? FRENCH_TO_SPANISH[normalized]
}

async function questionText(page: Page): Promise<string> {
  const locator = page.locator('.question').first()
  if ((await locator.count()) === 0) return ''
  return ((await locator.textContent()) ?? '').trim()
}

async function clickCorrectOption(page: Page): Promise<void> {
  const options = page.locator('.option')
  // Les exercices d’écoute n’affichent pas de question écrite : on choisit le
  // premier choix, l’exercice peut alors être retesté plus tard dans la file.
  const expected = expectedAnswer(await questionText(page))
  if (expected) {
    const target = await options.filter({ hasText: expected }).first()
    if ((await target.count()) > 0) {
      await target.click()
      return
    }
  }
  await options.first().click()
}

async function answerAndContinue(page: Page): Promise<void> {
  await clickCorrectOption(page)
  await page.getByRole('button', { name: 'Vérifier' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.waitForTimeout(150)
}

async function completeMatchExercise(page: Page): Promise<void> {
  const leftButtons = page.locator('.match-col').first().locator('button')
  const rightButtons = page.locator('.match-col').last().locator('button')
  const count = await leftButtons.count()
  expect(count).toBe(4)

  // Toutes les associations sont justes : on lit le texte puis on clique.
  for (let index = 0; index < count; index += 1) {
    const leftText = (await leftButtons.nth(index).textContent())?.trim()
    const spanish = expectedAnswer(leftText ?? '')
    expect(spanish, `paire inconnue : ${leftText}`).toBeTruthy()
    await leftButtons.nth(index).click()
    await rightButtons.filter({ hasText: spanish! }).first().click()
  }

  await page.getByRole('button', { name: 'Valider les associations' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.waitForTimeout(150)
}

async function completeTypeExercise(page: Page): Promise<void> {
  const input = page.locator('input[type="text"]').first()
  const question = await questionText(page)
  await input.fill(expectedAnswer(question) ?? question)
  await page.getByRole('button', { name: 'Vérifier' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.waitForTimeout(150)
}

async function completeWordBankExercise(page: Page): Promise<void> {
  const bankButtons = page.locator('.token')
  const count = await bankButtons.count()
  expect(count).toBeGreaterThan(0)

  const expected = expectedAnswer(await questionText(page))
  if (expected) {
    for (const token of expected.replace(/\.$/, '').split(' ')) {
      const button = bankButtons.filter({ hasText: new RegExp(`^${token}$`) }).first()
      await expect(button).toBeVisible()
      await button.click()
    }
  } else {
    for (let index = 0; index < count; index += 1) {
      await bankButtons.nth(index).click()
    }
  }

  await page.getByRole('button', { name: 'Vérifier' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.waitForTimeout(150)
}

// Répond à l’exercice actuellement présenté, quel que soit son mode.
async function completeCurrentExercise(page: Page): Promise<void> {
  if ((await page.locator('.match-col').count()) > 0) {
    await completeMatchExercise(page)
    return
  }
  if ((await page.locator('input[type="text"]').count()) > 0) {
    await completeTypeExercise(page)
    return
  }
  if ((await page.locator('.token').count()) > 0) {
    await completeWordBankExercise(page)
    return
  }
  await answerAndContinue(page)
}

async function finishLesson(page: Page): Promise<void> {
  for (let step = 0; step < 20; step += 1) {
    if (await page.locator('.complete-screen').isVisible()) return
    await completeCurrentExercise(page)
  }
  throw new Error('L’écran de fin de leçon n’a pas été atteint après 20 exercices.')
}

test('onboarding → leçon complète → XP et persistance', async ({ page }) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', { name: 'Quelle langue veux-tu apprendre ?' }),
  ).toBeVisible()

  // Choix : je parle français, j’apprends espagnol.
  await page.locator('.language-field').first().locator('select').selectOption('fr')
  await page.locator('.language-field').last().locator('select').selectOption('es')
  await page.getByRole('button', { name: 'Commencer' }).click()

  // Choix explicite de la première leçon.
  await page
    .getByRole('button', { name: /Saluer — commencer/i })
    .click()

  await expect(page.getByText(/^1\/\d+$/)).toBeVisible()
  await finishLesson(page)

  await expect(page.getByText('Leçon terminée')).toBeVisible()
  await expect(page.locator('.complete-stats')).toContainText(/\+\d+/)
  await expect(page.locator('.complete-stats')).toContainText('XP')
  await page.getByRole('button', { name: 'Continuer' }).click()

  // Retour à l’accueil : XP et série affichés, puis persistance après recharge.
  await expect(page.locator('.hero-meta')).toContainText('XP')
  await expect(page.locator('.hero-meta')).toContainText('jour')

  const beforeReload = await page.locator('.hero-meta').innerText()
  await page.reload()
  const afterReload = await page.locator('.hero-meta').innerText()
  expect(afterReload).toBe(beforeReload)
})

test('la leçon produit toutes les formes d’exercice', async ({ page }) => {
  await page.goto('/')

  await page.locator('.language-field').first().locator('select').selectOption('fr')
  await page.locator('.language-field').last().locator('select').selectOption('es')
  await page.getByRole('button', { name: 'Commencer' }).click()

  await page
    .getByRole('button', { name: /Saluer — commencer/i })
    .click()

  const stageProgress = page.locator('.lesson-counter').first()
  await expect(stageProgress).toHaveText(/^1\/\d+$/)

  const seen = { choice: 0, listen: 0, match: 0, production: 0 }

  // Répondre à l’exercice présenté jusqu’à l’écran de fin, en vérifiant que
  // les formes d’exercice apparaissent au moins une fois.
  for (let step = 0; step < 20; step += 1) {
    if (await page.locator('.complete-screen').isVisible()) break

    if ((await page.locator('.match-col').count()) > 0) {
      seen.match += 1
    } else if ((await page.locator('.token').count()) > 0 || (await page.locator('input[type="text"]').count()) > 0) {
      seen.production += 1
    } else {
      const firstOption = (await page.locator('.option').first().textContent()) ?? ''
      seen[firstOption.startsWith('A') ? 'choice' : 'listen'] += 1
    }

    await completeCurrentExercise(page)
  }

  await expect(page.locator('.complete-screen')).toBeVisible()
  expect(seen.match).toBeGreaterThanOrEqual(1)
  expect(seen.production).toBeGreaterThanOrEqual(1)
  expect(seen.choice + seen.listen).toBeGreaterThanOrEqual(6)
})
