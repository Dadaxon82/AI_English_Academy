import { expect, test } from '@playwright/test'
import { expectClean, watchErrors } from './helpers'

test('3D kafe: buyum bosiladi, suhbat ötiladi, natija qayta oçilganda ham turadi', async ({ page }) => {
  test.slow() // CI’da WebGL protsessorda çiziladi: test main’da ham 50–80 s oladi, çegara 90 s edi
  // CI brauzerida grafika karta yöq — eng yengil rejim
  await page.addInitScript(() => localStorage.setItem('aea-3d-grafika', 'low'))
  const errors = watchErrors(page)
  await page.goto('dialogues')
  await page.getByRole('button', { name: 'A1', exact: true }).click()
  await page.getByRole('button', { name: '3D sahnada' }).click()
  await expect(page.getByText('Topilgan sözlar')).toBeVisible({ timeout: 60_000 })

  await page.getByRole('button', { name: 'bread', exact: true }).click()
  await expect(page.getByText('Food made from flour.')).toBeVisible()
  await expect(page.getByText('1/9')).toBeVisible()

  await page.getByRole('button', { name: 'Davom etiş' }).click()
  await expect(page.getByLabel('3D sahna: kafe').getByText('Hello! What would you like?')).toBeVisible()
  for (const answer of ['Can', 'a', 'much']) {
    await page.getByRole('radio', { name: answer }).filter({ hasText: new RegExp(`^\\d*${answer}$`) }).click()
    await page.getByRole('button', { name: 'Tekşiriş' }).click()
    await page.getByRole('button', { name: /^(Davom etiş|Tuşundim)$/ }).click()
  }
  await expectClean(page, errors)
  await page.waitForTimeout(900)
  await page.reload()
  await page.getByRole('button', { name: 'A1', exact: true }).click()
  await expect(page.getByText('3/3').first()).toBeVisible()
})
