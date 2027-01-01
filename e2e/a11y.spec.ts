import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { disableHearts, skipThroughLesson } from './helpers'

/**
 * WCAG 2.1 AA — axe-core. Har marshrutda `serious` va `critical`
 * buzilishlar soni 0 bo'lishi shart (yorug' va qorong'i mavzuda).
 */
/**
 * Kirish animatsiyalari (fade-in, slide-up) tugashini kutamiz — aks holda axe
 * shaffof holatdagi matnni o'lchab, soxta kontrast xatosi beradi. Qat'iy vaqt
 * o'rniga haqiqiy holat: barcha cheklangan animatsiyalar `finished` bo'lsin.
 */
async function settleAnimations(page: import('@playwright/test').Page): Promise<void> {
  // Daraja bundle'lari lazy yuklanadi: avval ular kelsin, keyin kontent chizilsin.
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(150)
  await page.waitForFunction(
    () => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity),
    undefined,
    { timeout: 5000 },
  )
}

const ROUTES = [
  'dashboard', 'today', 'day/a1-day-01', 'practice', 'league', 'profile', 'path', 'sections', 'vocabulary', 'grammar', 'reading', 'listening',
  'writing', 'speaking', 'mock-exam', 'progress', 'errors', 'settings', 'mobile-app', 'onboarding', 'quick', 'dialogues', 'community', 'conversation', 'pronunciation', 'shorts', 'support',
  'alphabet/a0-p1-letter-a', 'alphabet/a0-p1-letter-e', 'alphabet/a0-p1-set-tvw', 'alphabet/a1-m2-meet', 'alphabet/a2-m2-voice-message', 'login', 'lang/de', 'yoq-sahifa',
]

for (const scheme of ['light', 'dark'] as const) {
  for (const route of ROUTES) {
    test(`a11y ${scheme}: /${route}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto(route)
      await page.locator('main, #root > *').first().waitFor()
      await settleAnimations(page)
      const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      const report = bad.map((v) => `${v.id} (${v.impact}) ×${v.nodes.length}: ${v.nodes.slice(0, 4).map((n) => n.target.join(' ')).join(' | ')}`)
      expect(report, 'serious/critical axe buzilişlari').toEqual([])
    })
  }
}

async function seriousViolations(page: import('@playwright/test').Page): Promise<string[]> {
  await settleAnimations(page)
  const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  return res.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.impact}) ×${v.nodes.length}: ${v.nodes.slice(0, 4).map((n) => n.target.join(' ')).join(' | ')}`)
}

for (const scheme of ['light', 'dark'] as const) {
  test(`a11y ${scheme}: dars içida (savol, natija, yakun)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await disableHearts(page)
    await page.goto('grammar')
    await page.getByRole('button', { name: 'Darsni boşlaş' }).first().click()
    const lesson = page.locator('.aea-lesson').first()
    const found: string[] = []
    // Qoida kartasi
    found.push(...(await seriousViolations(page)))
    await lesson.getByRole('button', { name: 'Davom etiş' }).click()
    // Savol (idle) va xato natija holati
    found.push(...(await seriousViolations(page)))
    await lesson.getByRole('button', { name: 'Ötkazib yuboriş' }).click()
    found.push(...(await seriousViolations(page)))
    await lesson.getByRole('button', { name: /^(Davom etiş|Tuşundim)$/ }).click()
    await skipThroughLesson(page)
    found.push(...(await seriousViolations(page)))
    expect([...new Set(found)], 'serious/critical axe buzilişlari').toEqual([])
  })
}

for (const scheme of ['light', 'dark'] as const) {
  test(`a11y ${scheme}: «5 daqiqa» sessiyasi içida`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto('quick')
    await page.getByRole('button', { name: /Boşlaş/ }).click()
    await expect(page.getByRole('button', { name: 'Bilaman →' })).toBeVisible()
    const found = await seriousViolations(page)
    await page.getByRole('button', { name: /tarjimani köriş/ }).click()
    found.push(...(await seriousViolations(page)))
    expect([...new Set(found)], 'serious/critical axe buzilişlari').toEqual([])
  })
}

for (const scheme of ['light', 'dark'] as const) {
  test(`a11y ${scheme}: suhbat darsi içida (öqiş, savol, izoh)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await disableHearts(page)
    await page.goto('dialogues')
    await page.getByRole('button', { name: 'Boşlaş' }).first().click()
    const lesson = page.locator('.aea-lesson').first()
    const found = await seriousViolations(page)
    await page.getByRole('button', { name: 'Özbekça tarjimani körsatiş' }).click()
    found.push(...(await seriousViolations(page)))
    await lesson.getByRole('button', { name: 'Davom etiş' }).click()
    found.push(...(await seriousViolations(page)))
    await skipThroughLesson(page)
    found.push(...(await seriousViolations(page)))
    expect([...new Set(found)], 'serious/critical axe buzilişlari').toEqual([])
  })
}
