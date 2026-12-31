import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { LETTER_LESSONS, allLetterItems } from '../src/content/a0/letters'
import { expectClean, expectNoHorizontalScroll, waitPersist, watchErrors } from './helpers'

/**
 * A0 harf darsi (A a): darslik → mashq daftari → mavzu testi → natija.
 * Javob tanlansa tekshiriladi: yozuvlarni tinglash shart emas.
 */
const letterA = LETTER_LESSONS[0]!
const URL = `alphabet/${letterA.id}`
const items = LETTER_LESSONS.flatMap(allLetterItems)

const lesson = (page: Page) => page.locator('.aea-lesson')
const go = (page: Page) => lesson(page).getByRole('button', { name: /^(Davom etiş|Tuşundim)$/ })
const hearts = (page: Page) => lesson(page).locator('[title^="Yuraklar:"]')

async function openItem(page: Page) {
  const id = await lesson(page).locator('fieldset input[type=radio]').first().getAttribute('name')
  return items.find((i) => i.id === id)!
}

async function answer(page: Page, correct = true): Promise<void> {
  const item = await openItem(page)
  const wrong = lesson(page).locator('fieldset input:enabled')
  const value = correct ? item.answerId : (await wrong.evaluateAll((els, key) => els.map((e) => (e as HTMLInputElement).value).find((v) => v !== key), item.answerId))!
  await lesson(page).locator('label', { has: page.locator(`input[value="${value}"]`) }).click()
  await lesson(page).getByRole('button', { name: 'Tekşiriş' }).click()
}

async function readBook(page: Page, l = letterA): Promise<void> {
  for (const card of l.book) {
    await expect(lesson(page).getByRole('heading', { level: 2 })).toContainText(card.titleUz)
    await go(page).click()
  }
}

/** Mashq daftarini to'g'ri javoblar bilan o'tish. */
async function doPractice(page: Page, l = letterA): Promise<void> {
  for (const step of l.practice) {
    if (step.kind === 'item') await answer(page)
    await go(page).click()
  }
}

test('harf darsi: boşidan yakungaça, töğri javoblar bilan', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('path')
  await page.getByRole('button', { name: /^A0/ }).or(page.getByRole('tab', { name: /^A0/ })).first().click()
  await page.getByRole('link', { name: /A a harfi: Boşlaş/ }).click()
  await readBook(page)
  await doPractice(page)
  for (const t of letterA.test) {
    await expect(lesson(page).getByRole('heading', { level: 2 })).toHaveText(t.items[0]!.promptUz)
    // Testda javobni ochib beradigan yordam yo'q
    await expect(lesson(page).getByText('Matnini körsatiş')).toHaveCount(0)
    await expect(page.getByText('Darslikni qayta oçiş')).toHaveCount(0)
    const key = t.items[0]!.options.find((o) => o.id === t.items[0]!.answerId)!.text
    if (key) {
      const around = await page.locator('main').evaluate((m) => {
        const copy = m.cloneNode(true) as HTMLElement
        copy.querySelectorAll('fieldset').forEach((f) => f.remove())
        return Array.from(copy.querySelectorAll('*')).flatMap((e) => Array.from(e.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent ?? '')).join(' ')
      })
      expect(around.split(/[^\p{L}\p{N}]+/u), t.items[0]!.id).not.toContain(key)
    }
    await answer(page)
    await go(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Dars yakunlandi' })).toBeVisible()
  await expect(page.getByText('5/5')).toBeVisible()
  await expect(page.getByText('4/4')).toBeVisible()
  await expect(page.getByText('Mustaqil bajarildi')).toHaveCount(4)
  await expect(hearts(page)).toHaveText('5')
  await waitPersist(page)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Dars yakunlandi' })).toBeVisible()
  await expectClean(page, errors)
})

for (const l of LETTER_LESSONS.slice(1)) {
  test(`harf darsi: ${l.titleUz} boşidan yakungaça`, async ({ page }) => {
    const errors = watchErrors(page)
    await page.goto(`alphabet/${l.id}`)
    await readBook(page, l)
    await doPractice(page, l)
    for (const t of l.test) {
      await expect(lesson(page).getByRole('heading', { level: 2 })).toHaveText(t.items[0]!.promptUz)
      await answer(page)
      await go(page).click()
    }
    await expect(page.getByRole('heading', { name: 'Dars yakunlandi' })).toBeVisible()
    await expect(page.getByText('Mustaqil bajarildi')).toHaveCount(4)
    await expectClean(page, errors)
  })
}

test('harf darsi: testdagi xato birinçi natija bölib qoladi, boşqa savol könikmani yopadi', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto(URL)
  await readBook(page)
  await doPractice(page)
  for (const i of letterA.test.keys()) {
    await answer(page, i !== 0)
    await expect(lesson(page).getByText('Izohi natija sahifasida.')).toBeVisible()
    await go(page).click()
  }
  await expect(hearts(page)).toHaveText('4')
  await expect(page.getByRole('heading', { name: 'Yana 1 ta könikma qoldi' })).toBeVisible()
  await expect(page.getByText('3/4')).toBeVisible()
  await page.getByRole('button', { name: 'Boşqa savol' }).click()
  expect((await openItem(page)).id).toBe(letterA.test[0]!.items[1]!.id)
  await answer(page)
  // Dars birinchi marta mustaqil yakunlandi: bitta yurak qaytadi
  await expect(lesson(page).getByText('Dars birinçi marta mustaqil yakunlandi: +1 yurak.')).toBeVisible()
  await go(page).click()
  await expect(page.getByRole('heading', { name: 'Dars yakunlandi' })).toBeVisible()
  await expect(page.getByText('Birinçi natija: xato')).toBeVisible()
  await expect(page.getByText('Boşqa savolda bajarildi')).toBeVisible()
  await expect(page.getByText('3/4')).toBeVisible()
  await expect(hearts(page)).toHaveText('5')
  await expectClean(page, errors)
})

test('harf darsi: yuraklar tugasa bepul tiklaniş maşqi 1 ta yurak qaytaradi', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto(URL)
  await readBook(page)
  // Namunadagi xato yurakni kamaytirmaydi
  await answer(page, false)
  await expect(lesson(page).getByText('Hali töğri emas. Yana bir urinib köring.')).toBeVisible()
  await expect(hearts(page)).toHaveText('5')
  await answer(page)
  await go(page).click()
  // Mashqdagi 5 xato: ikkita savolda ikkitadan, uchinchisida bitta
  let left = 5
  for (const _ of [1, 2]) {
    for (const last of [false, true]) {
      await answer(page, false)
      await expect(hearts(page)).toHaveText(String(--left))
      if (last) await go(page).click()
    }
  }
  await go(page).click()
  await answer(page, false)
  await expect(hearts(page)).toHaveText('0')
  await expect(page.getByRole('heading', { name: 'Yuraklar tugadi' })).toBeVisible()
  // Darslik 0 yurakda ham ochiq
  await page.getByText('Darslikni qayta oçiş').click()
  await expect(page.getByText('Bu harf qayerda kerak böladi?')).toBeVisible()
  await page.getByRole('button', { name: 'Tiklaniş maşqini boşlaş' }).click()
  await answer(page, false)
  await expect(hearts(page)).toHaveText('0')
  for (const _ of letterA.recovery) {
    await answer(page)
    await go(page).click()
  }
  await expect(hearts(page)).toHaveText('1')
  await expect(lesson(page).getByRole('button', { name: 'Tekşiriş' })).toBeVisible()
  await expectClean(page, errors)
})

test('harf darsi: qayta oçilganda qadam va variantlar tartibi özgarmaydi', async ({ page }) => {
  await page.goto(URL)
  await readBook(page)
  await answer(page)
  await go(page).click()
  const order = () => lesson(page).locator('fieldset input').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))
  const before = await order()
  await waitPersist(page)
  await page.reload()
  await expect(lesson(page).getByRole('heading', { level: 2 })).toBeVisible()
  expect(await order()).toEqual(before)
})

test('harf darsi: yozuv oxirigaça tinglanmasa ham tanlangan javob tekşiriladi', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto(URL)
  await readBook(page)
  await answer(page)
  await go(page).click()
  const check = lesson(page).getByRole('button', { name: 'Tekşiriş' })
  await expect(check).toBeDisabled()
  await expect(lesson(page).getByText('Tekşiriş uçun bitta javobni tanlang.')).toBeVisible()
  const play = lesson(page).getByRole('button', { name: /^Tinglaş/ })
  await play.click()
  await expect(play).toHaveAccessibleName(/pauza/)
  await answer(page)
  await expect(go(page)).toBeVisible()
  await expectClean(page, errors)
})

test('harf darsi: 360 px kenglikda sahifa yonga surilmaydi', async ({ page, context, isMobile }) => {
  test.skip(!isMobile, 'telefon kengligi')
  await page.setViewportSize({ width: 360, height: 740 })
  for (const route of ['path', 'dashboard', 'today', 'practice', 'league', 'profile', 'vocabulary', 'settings', URL]) {
    await page.goto(route)
    await page.locator('main').first().waitFor()
    await page.waitForLoadState('networkidle')
    await expectNoHorizontalScroll(page)
  }
  // Oflaynda sahifa tepasida xabar çiqadi, menyu joyida qoladi
  await page.goto('practice')
  await context.setOffline(true)
  await expect(page.getByText(/Internet yöq\. Natija şu qurilmada saqlanadi/)).toBeVisible()
  await expectNoHorizontalScroll(page)
  await expect(page.getByRole('navigation', { name: 'Tez navigatsiya' })).toBeInViewport({ ratio: 1 })
})

test('harf darsi: faqat klaviatura bilan', async ({ page, isMobile }) => {
  test.skip(isMobile, 'telefonda klaviatura yöq')
  await page.goto(URL)
  await readBook(page)
  const item = await openItem(page)
  const at = await lesson(page).locator('fieldset input').evaluateAll((els, key) => els.findIndex((e) => (e as HTMLInputElement).value === key), item.answerId)
  await expect(lesson(page).getByRole('heading', { level: 2 })).toBeFocused()
  await page.keyboard.press(String(at + 1))
  await page.keyboard.press('Enter')
  await expect(lesson(page).getByText(item.whyUz)).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(lesson(page).getByText(letterA.practice.flatMap((s) => (s.kind === 'item' ? [s.item.promptUz] : []))[1]!)).toBeVisible()
  // Tinglash tugmasi ham Tab va Enter bilan bosiladi
  await page.keyboard.press('Tab')
  await expect(lesson(page).getByRole('button', { name: /^Tinglaş/ })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(lesson(page).getByRole('button', { name: /^Tinglaş/ })).toHaveAccessibleName(/pauza/)
})

test('mikrofon rad etilganda: harf darsi uni söramaydi, gapiriş matn bilan davom etadi', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { micAsked: number }
    w.micAsked = 0
    const getUserMedia = async () => {
      w.micAsked++
      throw new DOMException('Permission denied', 'NotAllowedError')
    }
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia } })
  })
  const asked = () => page.evaluate(() => (window as unknown as { micAsked: number }).micAsked)
  await page.goto(URL)
  await readBook(page)
  await doPractice(page)
  expect(await asked()).toBe(0)
  await waitPersist(page)
  await page.goto('speaking')
  await page.getByRole('button', { name: 'Yozişni boşlaş' }).click()
  await expect(page.getByText('Mikrofonga ruxsat berilmadi.')).toBeVisible()
  expect(await asked()).toBe(1)
  await page.getByRole('textbox', { name: 'Matnli javob' }).fill('My name is Aziza. I am from Samarkand.')
  await expect(page.getByRole('button', { name: 'Yozişni boşlaş' })).toBeEnabled()
  await page.goto(URL)
  await expect(hearts(page)).toHaveText('5')
})

test.describe('audio uzilganda', () => {
  // Xizmat ishchisi so'rovni o'zi qilsa `route` uni ko'rmaydi.
  test.use({ serviceWorkers: 'block' })

  test('harf darsi: yozuv oçilmasa jarima yöq, qayta urinsa davom etadi', async ({ page }) => {
    await page.route('**/audio/a0-p1-*.wav', (r) => r.abort())
    await page.goto(URL)
    await readBook(page)
    await answer(page)
    await go(page).click()
    const play = lesson(page).getByRole('button', { name: /^Tinglaş/ })
    await play.click()
    await lesson(page).locator('fieldset label').first().click()
    await expect(lesson(page).getByRole('alert')).toContainText('Yozuv oçilmadi.')
    await expect(lesson(page).getByRole('button', { name: 'Tekşiriş' })).toBeDisabled()
    await expect(lesson(page).getByRole('button', { name: 'Savolni qoldiriş' })).toBeVisible()
    await expect(hearts(page)).toHaveText('5')
    await page.unroute('**/audio/a0-p1-*.wav')
    await play.click()
    await expect(lesson(page).getByRole('alert')).toHaveCount(0)
    await answer(page)
    await expect(go(page)).toBeVisible()
    await expect(hearts(page)).toHaveText('5')
  })
})

for (const scheme of ['light', 'dark'] as const) {
  test(`a11y ${scheme}: harf darsi içida (savol, xato izohi, natija)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    const bad: string[] = []
    const scan = async (where: string) => {
      const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      for (const v of res.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical')) bad.push(`${where}: ${v.id} ${v.nodes[0]?.target.join(' ')}`)
    }
    await page.goto(URL)
    await readBook(page)
    await scan('savol')
    await answer(page, false)
    await scan('yordam')
    await answer(page)
    await scan('izoh')
    await go(page).click()
    await doPracticeFrom(page, 1)
    for (const i of letterA.test.keys()) {
      await answer(page, i !== 1)
      await go(page).click()
    }
    await expect(page.getByRole('heading', { name: 'Yana 1 ta könikma qoldi' })).toBeVisible()
    await scan('natija')
    expect(bad, 'serious/critical axe buzilişlari').toEqual([])
  })
}

async function doPracticeFrom(page: Page, from: number): Promise<void> {
  for (const step of letterA.practice.slice(from)) {
    if (step.kind === 'item') await answer(page)
    await go(page).click()
  }
}
