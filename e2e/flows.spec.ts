import { expect, test, type Page } from '@playwright/test'
import { answerSomething, disableHearts, expectClean, expectNoHorizontalScroll, skipThroughLesson, waitPersist, watchErrors } from './helpers'

/**
 * 5 asosiy oqim. Har test toza brauzer kontekstida (bo'sh IndexedDB) —
 * mehmon (mahalliy) rejim, Supabase kalitlarisiz.
 */

test('onboarding → dashboard', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('dashboard')
  await page.getByRole('button', { name: 'Darajani tanlaş' }).click()
  await page.getByRole('button', { name: 'Davom etiş' }).click()
  await page.getByRole('button', { name: 'Davom etiş' }).click()
  await page.getByRole('button', { name: 'Hozir ötkazmayman' }).click()
  await expect(page.getByRole('heading', { name: /Hammasi tayyor/ })).toBeVisible()
  await page.getByRole('button', { name: 'Darslarni boşlaş' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  // Onboarding yakunlangan — daraja taklifi qayta chiqmaydi
  await expect(page.getByRole('button', { name: 'Darajani tanlaş' })).toHaveCount(0)
  await expectClean(page, errors)
})

test('dars rejimi: grammatika darsi oxirigaça', async ({ page }) => {
  const errors = watchErrors(page)
  await disableHearts(page)
  await page.goto('grammar')
  await page.getByRole('button', { name: 'Darsni boşlaş' }).first().click()
  await expect(page.locator('.aea-lesson').first()).toBeVisible()
  await expectClean(page, errors)
  await skipThroughLesson(page)
  await expect(page.getByText(/Aniqlik/).first()).toBeVisible()
  await expectClean(page, errors)
})

test('söz öyini: luğat öyini oxirigaça', async ({ page }) => {
  const errors = watchErrors(page)
  await disableHearts(page)
  await page.goto('vocabulary')
  await page.getByRole('button', { name: 'Öyinni boşlaş' }).click()
  await expect(page.locator('.aea-lesson').first()).toBeVisible()
  await expectClean(page, errors)
  // Söz öyinida xatolar raundi ham bor (ötkazilgan maşqlar qaytadi) — qadamlar köproq.
  await skipThroughLesson(page, 200)
  await expectClean(page, errors)
})

test('sakraş testi: savollarga javob va natija', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('sections')
  await page.getByRole('button', { name: /sakraş testi/i }).first().click()
  await page.getByRole('button', { name: 'Testni boşlaş' }).click()
  const result = page.getByText(/Sakraş testi topşirildi|sakraş uçun yetarli emas/)
  for (let i = 0; i < 40 && !(await result.count()); i++) {
    const runner = page.locator('.aea-lesson').first()
    await answerSomething(runner)
    await runner.getByRole('button', { name: 'Tekşiriş' }).click()
    await runner.getByRole('button', { name: /^(Davom etiş|Tuşundim)$/ }).click()
  }
  await expect(result).toBeVisible()
  await expectClean(page, errors)
})

test('xatolar öyini: xato qilingan maşqlarni qayta işlaş', async ({ page }) => {
  const errors = watchErrors(page)
  await disableHearts(page)
  // Xato yaratamiz: grammatika darsini o'tkazib yuborib o'tamiz
  await page.goto('grammar')
  await page.getByRole('button', { name: 'Darsni boşlaş' }).first().click()
  await skipThroughLesson(page)
  await waitPersist(page)

  await page.goto('errors')
  const card = page.locator('div.rounded-2xl', { hasText: 'Xatolarni tuzatiş' }).last()
  const start = card.getByRole('button', { name: 'Boşlaş' })
  await expect(start).toBeEnabled()
  await start.click()
  await expect(page.locator('.aea-lesson').first()).toBeVisible()
  await expectClean(page, errors)
  await skipThroughLesson(page)
  await expectClean(page, errors)
})

test('A2: onboardingda A2 tanlansa — yöl, grammatika va tinglaş A2 kontentini oçadi', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('onboarding')
  await page.getByRole('button', { name: /^A2/ }).first().click()
  await page.getByRole('button', { name: 'Davom etiş' }).click()
  await page.getByRole('button', { name: 'Davom etiş' }).click()
  await page.getByRole('button', { name: 'Hozir ötkazmayman' }).click()
  await page.getByRole('button', { name: 'Darslarni boşlaş' }).click()
  await waitPersist(page)
  await page.goto('path')
  await expect(page.getByText('Ötgan hafta oxiri').first()).toBeVisible()
  await page.goto('grammar')
  await expect(page.getByText(/Past Simple/).first()).toBeVisible()
  await page.goto('listening')
  await page.getByRole('button', { name: 'Topşiriqni oçiş' }).first().click()
  // Yozuvi bor: manbasi oçiq yozilgan, matn birinçi eşitişgaça yopiq
  await expect(page.getByText(/Ovoz sintezlangan: Kokoro-82M/).first()).toBeVisible()
  await expect(page.getByText('Only for ten minutes!')).toHaveCount(0)
  await page.getByRole('button', { name: 'Hozir oçiş' }).click()
  await expect(page.getByText(/Only for ten minutes!/).first()).toBeVisible()
  await expectClean(page, errors)
})

test('C1: onboardingda C1 tanlansa — yöl va grammatika C1 kontentini oçadi', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('onboarding')
  await page.getByRole('button', { name: /^C1/ }).first().click()
  await page.getByRole('button', { name: 'Davom etiş' }).click()
  await page.getByRole('button', { name: 'Davom etiş' }).click()
  await page.getByRole('button', { name: 'Hozir ötkazmayman' }).click()
  await page.getByRole('button', { name: 'Darslarni boşlaş' }).click()
  await waitPersist(page)
  await page.goto('path')
  await expect(page.getByText('Tanqidiy fikrlaş va ritorika').first()).toBeVisible()
  await page.goto('grammar')
  await expect(page.getByText(/Inversion/).first()).toBeVisible()
  await page.goto('listening')
  await expect(page.getByText('Ovoz: qurilmangizning nutq sintezi').first()).toBeVisible()
  // Fayl yo'q — soxta pleyer ko'rsatilmaydi
  await expect(page.locator('audio')).toHaveCount(0)
  await expectClean(page, errors)
})

test('A0 (noldan): «A0.1 dan boşlaş» → öquv yöli A0, birinçi grammatika darsi oxirigaça', async ({ page }) => {
  const errors = watchErrors(page)
  await disableHearts(page)
  await page.goto('sections')
  await expect(page.getByText('Ixtiyoriy').first()).toBeVisible()
  await page.getByRole('button', { name: 'A0.1 dan boşlaş' }).click()
  await expect(page).toHaveURL(/\/path$/)
  await expect(page.getByText('Salom va alifbo').first()).toBeVisible()
  await waitPersist(page)
  await page.goto('grammar')
  await expect(page.getByText(/Alifbo va ism/).first()).toBeVisible()
  await page.getByRole('button', { name: 'Darsni boşlaş' }).first().click()
  await skipThroughLesson(page)
  await expectClean(page, errors)
})

test('öquv yöli: A0 … C1 darajalari, har birida 1–7-kun kartalari; yuqori daraja qulflangan', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('path')
  const dayCards = page.locator('h2', { hasText: /^\d-kun — / })
  await expect(dayCards).toHaveCount(7)
  await expect(page.getByRole('button', { name: /^A1/ })).toHaveAttribute('aria-pressed', 'true')
  for (const lvl of ['A0', 'A2', 'B1', 'B2', 'C1']) {
    await page.getByRole('button', { name: new RegExp(`^${lvl}`) }).click()
    await expect(page.getByRole('heading', { name: `${lvl} darajasi kunlari` })).toBeVisible()
    await expect(dayCards).toHaveCount(7)
    await expect(dayCards.first()).toHaveText(/^1-kun — /)
    await expect(dayCards.last()).toHaveText(/^7-kun — /)
  }
  // C1 — joriy (A1) darajadan yuqori: qulf haqida tuşuntiriş va sakraş testiga havola
  await expect(page.getByText(/C1 darajasi hali qulflangan/)).toBeVisible()
  await expectClean(page, errors)
})

test('320 px kenglikda sahifalar yonga surilmaydi', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'telefon kengligi')
  await page.setViewportSize({ width: 320, height: 640 })
  for (const route of ['dashboard', 'today', 'day/a1-day-01', 'practice', 'league', 'profile', 'settings', 'vocabulary', 'listening', 'onboarding', 'login', 'lesson/a1-day-01/grammar']) {
    await page.goto(route)
    await page.locator('main').first().waitFor()
    await page.waitForLoadState('networkidle')
    await expectNoHorizontalScroll(page)
  }
})

test('SEO/OG meta va PWA manifest skrinşotlari haqiqatan mavjud', async ({ page, request }) => {
  await page.goto('dashboard')
  const og = await page.locator('meta[property="og:image"]').getAttribute('content')
  expect(og).toMatch(/^https:\/\/.+\/og-image\.png$/)
  expect(await page.locator('meta[name="twitter:card"]').getAttribute('content')).toBe('summary_large_image')
  // Rasm fayli build'da bor (mutlaq URL Pages'ga ishora qiladi — shu nisbiy yo'lni tekshiramiz)
  expect((await request.get('og-image.png')).status()).toBe(200)
  const manifest = await (await request.get('manifest.webmanifest')).json()
  expect(manifest.screenshots.length).toBeGreaterThanOrEqual(2)
  // Status yetarli emas: `vite preview` yöq faylga ham index.html qaytaradi.
  for (const s of manifest.screenshots) expect((await request.get(s.src)).headers()['content-type'], s.src).toBe('image/png')
})

test('boş sahifa: joriy dars bitta bosişda oçiladi, tugagaç keyingi tugun oçiladi', async ({ page }) => {
  const errors = watchErrors(page)
  await disableHearts(page)
  await page.goto('dashboard')
  await page.getByRole('button', { name: /^Luğat:/ }).first().click()
  await expect(page).toHaveURL(/\/lesson\/a1-day-01\/vocabulary$/)
  // Dars tölaqonli ekranda: menyu körinmaydi
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await skipThroughLesson(page, 200)
  await page.locator('.aea-lesson').getByRole('button', { name: 'Davom etiş' }).click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('button', { name: /^Luğat: .* — natija \d+%/ }).first()).toBeVisible()
  await expectClean(page, errors)
})

test('xarita: tugun bosilsa bölim darsi oçiladi, yakunlangaç ball tugun ustida', async ({ page }) => {
  const errors = watchErrors(page)
  await disableHearts(page)
  await page.goto('path')
  await page.getByRole('button', { name: /^Grammatika:/ }).first().click()
  await expect(page).toHaveURL(/\/lesson\/a1-day-01\/grammar$/)
  await skipThroughLesson(page)
  await expect(page.locator('dl div', { hasText: 'Aniqlik' })).toContainText(/\d+%/)
  await page.getByRole('button', { name: 'Davom etiş' }).last().click()
  await expect(page).toHaveURL(/\/path$/)
  await expect(page.getByRole('button', { name: /^Grammatika: .* — natija \d+%/ }).first()).toBeVisible()
  await expectClean(page, errors)
})

test('xarita oflayn: sahna va medal rasmlari internetsiz ham oçiladi', async ({ page, context }) => {
  const errors = watchErrors(page)
  await page.goto('path')
  // Service worker o'rnatilib (oflayn kesh to'lib), sahifani boshqaruvga olsin.
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
  // Hisobdan chiqish «aea-» keshlarini o'chiradi (`lib/auth.ts`) — rasmlar shunda ham qolishi kerak.
  await page.evaluate(async () => {
    for (const name of await caches.keys()) if (name.startsWith('aea-')) await caches.delete(name)
  })
  await context.setOffline(true)
  await page.reload()
  const images = page.getByRole('group', { name: 'Öquv yöli xaritasi' }).locator('image')
  await expect(images.first()).toBeAttached()
  const broken = await images.evaluateAll(async (els) => {
    const failed = await Promise.all(
      els.map((el) => (el as unknown as HTMLImageElement).decode().then(() => null, () => el.getAttribute('href'))),
    )
    return [...new Set(failed.filter((href) => href !== null))]
  })
  expect(broken, 'oflaynda oçilmagan rasmlar').toEqual([])
  await expectClean(page, errors)
})

test('«5 daqiqa»: Bugun → sessiya, suriş va tugmalar bilan baholaş', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('today')
  await page.getByRole('link', { name: '5 daqiqa boşlaş' }).click()
  await expect(page).toHaveURL(/\/quick$/)
  await page.getByRole('button', { name: /Boşlaş/ }).click()
  const card = page.getByRole('button', { name: /tarjimani köriş/ })
  await expect(card).toBeVisible()
  const counter = page.getByText(/^1 \/ \d+$/)
  await expect(counter).toBeVisible()
  // O'ngga surish — «Bilaman» (sichqoncha/barmoq bilan bir xil Pointer hodisalari).
  const box = (await card.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + box.width * 0.4, box.y + box.height / 2, { steps: 8 })
  await expectNoHorizontalScroll(page) // karta surilganda sahifa surilmaydi
  await page.mouse.up()
  await expect(page.getByText(/^2 \/ \d+$/)).toBeVisible()
  await page.getByRole('button', { name: '← Yana' }).click()
  await expect(page.getByText(/^3 \/ \d+$/)).toBeVisible()
  await expectClean(page, errors)
})

test('suhbatlar: A1 suhbati oxirigaça va xato Takrorlaş menejeriga tuşadi', async ({ page }) => {
  const errors = watchErrors(page)
  await disableHearts(page)
  await page.goto('dialogues')
  await expect(page.getByRole('heading', { name: 'Real hayot suhbatlari' })).toBeVisible()
  await page.getByRole('button', { name: 'Boşlaş' }).first().click()
  await expect(page.locator('.aea-lesson').first()).toBeVisible()
  await skipThroughLesson(page)
  await expect(page.getByText('Dars tugadi!')).toBeVisible()
  await expectClean(page, errors)
  await waitPersist(page)
  await page.goto('errors')
  // 3 ta böşliq + 2 ta video short (hammasi ötkazib yuborildi)
  await expect(page.getByRole('heading', { name: /Bugungi takror: 5 ta xato \+ 0 ta söz/ })).toBeVisible()
  await page.getByRole('button', { name: 'Takrorlaşni boşlaş' }).click()
  await expect(page.locator('.aea-lesson').first()).toBeVisible()
  await expectClean(page, errors)
})

test('suhbatdoş: stsenariy rejimida kafe suhbati oxirigaça', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('conversation')
  await expect(page.getByText(/AI ulanmagan/)).toBeVisible()
  await page.getByRole('article').filter({ hasText: 'Kafeda buyurtma beriş' }).getByRole('button', { name: 'Gaplaşiş' }).click()
  for (const t of ['Can I have tea please', 'I would like a sandwich', 'How much is it']) {
    await page.getByLabel('Javobingiz').fill(t)
    await page.getByRole('button', { name: 'Yuboriş' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Suhbat yakunlandi' })).toBeVisible()
  await expectClean(page, errors)
})

test('immersion: Sozlamada yoqilsa luğat kartasida tarjima yaşirinadi va tugma bilan oçiladi', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('settings')
  await page.getByRole('checkbox', { name: /Özbekça tarjimalarni yaşiriş/ }).check()
  await page.goto('vocabulary')
  await page.getByRole('button', { name: 'Röyxat' }).click()
  const card = page.locator('article').first()
  await expect(card.getByRole('button', { name: 'Tarjimani körsatiş' })).toBeVisible()
  await card.getByRole('button', { name: 'Tarjimani körsatiş' }).click()
  await expect(card.getByRole('button', { name: 'Tarjimani körsatiş' })).toHaveCount(0)
  await page.goto('pronunciation')
  await expect(page.getByRole('heading', { name: 'Talaffuz maşqi' })).toBeVisible()
  await expectClean(page, errors)
})

test('video shortlar: playlist oxirigaça, short pleyer va javobdan keyin subtitr', async ({ page }) => {
  const errors = watchErrors(page)
  await disableHearts(page)
  await page.goto('shorts')
  await expect(page.getByRole('heading', { name: 'Video shortlar' })).toBeVisible()
  await page.getByRole('button', { name: /shortlarni köriş/ }).first().click()
  await expect(page.locator('.aea-lesson').first()).toBeVisible()
  const player = page.getByRole('figure', { name: /Video short/ })
  await expect(player).toBeVisible()
  await expect(player.getByLabel('Subtitr javobdan keyin oçiladi')).toBeVisible()
  // Birinçi variantni tanlab tekşiramiz — subtitr oçiladi
  await page.getByRole('radio').first().click()
  await page.getByRole('button', { name: 'Tekşiriş' }).click()
  await expect(player.getByLabel('Subtitr javobdan keyin oçiladi')).toHaveCount(0)
  await page.getByRole('button', { name: /^(Davom etiş|Tuşundim)$/ }).click()
  await skipThroughLesson(page)
  await expect(page.getByText('Dars tugadi!')).toBeVisible()
  await expectClean(page, errors)
})

test('3D olam: rejim tugmasi, NPC suhbati, stansiya darsi va qaytgach mukofot', async ({ page }) => {
  const errors = watchErrors(page)
  await disableHearts(page)
  await page.goto('path')
  await page.getByRole('button', { name: /3D olam/ }).click()
  // Stansiyalar ro'yxati — sahnaning muqobili (WebGL bo'lmasa ham ishlaydi)
  const list = page.getByRole('list', { name: 'Stansiyalar' })
  await expect(list.getByRole('button', { name: /1\. Luğat/ })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Öyin körsatkiçlari' })).toContainText('0/18')

  // Qulflangan stansiya: NPC sababini aytadi, boshlash tugmasi yo'q
  await list.getByRole('button', { name: /2\. Grammatika/ }).click()
  const locked = page.getByRole('dialog', { name: /2-stansiya/ })
  await expect(locked).toContainText('«Luğat» stansiyasini yakunlang')
  await expect(locked.getByRole('button', { name: /boşlaş/ })).toHaveCount(0)
  await locked.getByRole('button', { name: 'Tuşunarli' }).click()

  // Ochiq stansiya → haqiqiy dars
  await list.getByRole('button', { name: /1\. Luğat/ }).click()
  const dlg = page.getByRole('dialog', { name: /1-stansiya: Luğat/ })
  await expect(dlg).toContainText('Are you ready?')
  await dlg.getByRole('button', { name: 'Javob beriş va boşlaş' }).click()
  await expect(page).toHaveURL(/lesson\/a1-day-01\/vocabulary/)
  await skipThroughLesson(page)
  await waitPersist(page)

  // Qaytish: 3D rejim saqlangan, mukofot oynasi, keyingi stansiya ochilgan
  await page.locator('.aea-lesson').getByRole('button', { name: 'Davom etiş' }).click()
  const reward = page.getByRole('dialog', { name: 'Stansiya mukofoti' })
  await expect(reward).toContainText('Stansiya yakunlandi')
  await expect(reward).toContainText('🪙 +10')
  await reward.getByRole('button', { name: 'Davom etiş' }).click()
  await expect(list.getByRole('button', { name: /✅ 1\. Luğat/ })).toBeVisible()
  await expect(list.getByRole('button', { name: /▶ 2\. Grammatika/ })).toBeVisible()
  await expectClean(page, errors)
})

test('mock imtihon: yozilgan va aytilgan javob natijada ball bilan çiqadi', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('mock-exam')
  await page.getByRole('button', { name: 'Imtihonni boşlaş' }).click()
  await page.getByRole('button', { name: 'Writing' }).click()
  await page.getByLabel('Imtihon javobi').fill('Dear Miss Sarah, last weekend I visited my grandparents and we cooked plov. Now I am doing my homework. Can we meet on Friday?')
  await page.getByRole('button', { name: 'Speaking' }).click()
  await page.getByLabel('Gapiriş bölimi javobi').fill('I usually wake up at six and I go to school by bus. In the evening I can help my mother.')
  await expectClean(page, errors)
  await page.getByRole('button', { name: 'Imtihonni yakunlaş' }).click()
  await page.getByRole('button', { name: 'Ha, yakunlaş' }).click()
  await expect(page.getByText('Yoziş: javobingiz tahlili')).toBeVisible()
  await expect(page.getByText('Gapiriş: javobingiz tahlili')).toBeVisible()
  await expect(page.getByText(/^\d+ ball$/)).toHaveCount(2)
  await expectClean(page, errors)
})

test.describe('Mobil ilova (APK)', () => {
  const openFromMenu = async (page: Page) => {
    await page.goto('dashboard')
    const wide = (page.viewportSize()?.width ?? 0) >= 1024
    const nav = page.getByRole('navigation', { name: wide ? 'Asosiy navigatsiya' : 'Tez navigatsiya' })
    // Menyu: beş asosiy tugma; kompyuterda pastda Mobil ilova va Sozlamalar ham bor.
    await expect(nav.getByRole('link', { name: 'Profil' })).toBeVisible()
    const names = (await nav.locator('a:visible').allInnerTexts()).map((n) => n.trim()).filter((n) => !n.startsWith('AI English'))
    expect(names).toEqual(['Yöl', 'Maşq', 'Luğat', 'Liga', 'Profil', ...(wide ? ['Mobil ilova', 'Sozlamalar'] : [])])
    // Telefonda Profil içida.
    if (!wide) await nav.getByRole('link', { name: 'Profil' }).click()
    await page.getByRole('link', { name: /^Mobil ilova/ }).first().click()
  }

  test('menyu bosilganda APK yuklanadi, sahifa oçiq qoladi', async ({ page }) => {
    const errors = watchErrors(page)
    // GitHub’ning haqiqiy javobi kabi: fayl `attachment` bölib keladi
    await page.context().route('https://github.com/**', (r) =>
      r.fulfill({
        body: 'apk',
        headers: { 'content-type': 'application/vnd.android.package-archive', 'content-disposition': 'attachment; filename=app-release.apk' },
      }),
    )
    await page.context().route('https://api.github.com/**', (r) =>
      r.fulfill({
        headers: { 'access-control-allow-origin': '*' },
        json: [
          { tag_name: 'v9.1.0-mobile', published_at: '2027-01-02T10:00:00Z', assets: [{ name: 'app-release.apk' }], body: '## 9.0.0 dan keyin nima özgardi\n\n- Yangi band\n' },
          { tag_name: 'v9.0.0-mobile', published_at: '2027-01-01T10:00:00Z', assets: [{ name: 'app-release.apk' }], body: '## 8.0.0 dan keyin nima özgardi\n\n- Eski band\n' },
        ],
      }),
    )
    const first = page.waitForEvent('download')
    await openFromMenu(page)
    const file = await first
    expect(file.url()).toBe('https://github.com/Dadaxon82/AI_English_Academy/releases/latest/download/app-release.apk')
    expect(file.suggestedFilename()).toBe('app-release.apk')
    await expect(page).toHaveURL(/\/mobile-app$/)
    await expect(page.getByRole('heading', { name: 'Mobil ilova', level: 1 })).toBeVisible()
    await expect(page.getByText('Versiya 9.1.0')).toBeVisible()
    await expect(page.getByText('Yangi band')).toBeVisible()
    await expect(page.getByText('Eski band')).toBeHidden()
    await page.getByText('Oldingi versiyalarda nima özgargan').click()
    await expect(page.getByText('Eski band')).toBeVisible()
    const again = page.waitForEvent('download')
    await page.getByRole('button', { name: 'APK yuklab oliş' }).click()
    await again
    await expectClean(page, errors)
  })

  test('GitHub javob bermasa, sahifa versiyani uydirmaydi, yuklab oliş işlaydi', async ({ page }) => {
    await page.context().route('https://api.github.com/**', (r) => r.fulfill({ status: 403, body: '{}' }))
    await page.goto('mobile-app')
    await expect(page.getByText(/Versiya raqamini yuklab bölmadi/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'APK yuklab oliş' })).toBeVisible()
    await expectNoHorizontalScroll(page)
  })

  test.describe('iPhone', () => {
    test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' })
    test('APK yuklanmaydi, sababi va muqobil yöl aytiladi', async ({ page }) => {
      const errors = watchErrors(page)
      const github: string[] = []
      page.on('request', (r) => r.url().includes('github.com') && github.push(r.url()))
      await openFromMenu(page)
      await expect(page.getByText(/APK fayl faqat Android uçun/)).toBeVisible()
      await expect(page.getByText(/Boş ekranga qöşiş/)).toBeVisible()
      await expect(page.getByRole('button', { name: 'APK yuklab oliş' })).toHaveCount(0)
      expect(github).toEqual([])
      await expectClean(page, errors)
    })
  })
})
