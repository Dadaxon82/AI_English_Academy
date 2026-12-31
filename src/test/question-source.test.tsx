/**
 * Savol manbasi (`src/components/QuestionSource.tsx`).
 *
 * Matnga yoki audioga tayanadigan savol qayerda chiqmasin, manbasi yonida
 * bo'lishi kerak: kun testi, sakrash testi, Xatolar kundaligi. Manbasiz
 * True / False / Not Given savoliga asosli javob berib bo'lmaydi.
 */

import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import ExerciseRunner from '../components/ExerciseRunner'
import { LOADED_LEVELS, allExercises, diagnosticTest, findExercise, findQuestionSource, getBundle, loadLevels, type Exercise } from '../content'
import { StoreProvider } from '../lib/store'

let host: HTMLElement | null = null
let root: Root | null = null

function show(el: ReactElement) {
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root?.render(<StoreProvider userId="u-source-test">{el}</StoreProvider>))
}

function question(id: string, sourceOnPage?: boolean) {
  const exercise = findExercise(id) as Exercise
  show(<ExerciseRunner exercise={exercise} index={0} total={1} checked={() => undefined} onNext={() => undefined} heartFree sourceOnPage={sourceOnPage} />)
}

const toggle = () => host!.querySelector<HTMLButtonElement>('button[aria-expanded]')!
const region = (label: string) => host?.querySelector(`[role="region"][aria-label="${label}"]`) ?? null

beforeAll(async () => {
  await loadLevels()
})

afterEach(() => {
  act(() => root?.unmount())
  host?.remove()
  root = null
  host = null
})

describe('Savol manbasi', () => {
  it('barça darajalarda har bir havola mavjud matn yoki suhbatga boradi', () => {
    const linked = LOADED_LEVELS.flatMap((l) => allExercises(l)).filter((e) => 'passageId' in e && e.passageId)
    expect(linked.length).toBeGreaterThan(300)
    for (const e of linked) {
      const source = findQuestionSource((e as { passageId: string }).passageId)
      const size = source?.kind === 'passage' ? source.item.paragraphs.length : source?.item.audio.transcript.length
      expect(size, e.id).toBeGreaterThan(0)
    }
  })

  it('öqiş va tinglaş savoli dars taşqarisida ham manbasiz qolmaydi', () => {
    for (const e of LOADED_LEVELS.flatMap((l) => allExercises(l)).filter((x) => x.skill === 'reading' || x.skill === 'listening'))
      expect(Boolean(e.passageId || ('passageExcerpt' in e && e.passageExcerpt)), e.id).toBe(true)
    question('a0-ex-r1-06') // «My first ___ is Malika»
    act(() => toggle().click())
    expect(region('Savol matni')?.textContent).toContain('My first name is Malika.')
  })

  it('A1 kun testi: matn tugma bilan oçiladi, uçta javob bor', () => {
    question('a1-ex-t2-04')
    // Topşiriqlarning bir qismi «matnni eslab» deydi: matn özi oçilib turmaydi.
    expect(region('Savol matni')).toBeNull()
    act(() => toggle().click())
    const text = region('Savol matni')
    const passage = getBundle('A1').reading.find((r) => r.id === 'a1-r2-text-01')!
    for (const p of passage.paragraphs) expect(text?.textContent).toContain(p)
    // Uzun matn klaviaturada ham aylanadi.
    expect(text?.getAttribute('tabindex')).toBe('0')
    for (const option of ['True', 'False', 'Not Given']) expect(host?.textContent).toContain(option)
  })

  it('matnni oçib, qayta yopiş mumkin', () => {
    question('a1-ex-t2-04')
    expect(toggle().textContent).toContain('Matnni köriş')
    expect(toggle().getAttribute('aria-expanded')).toBe('false')
    act(() => toggle().click())
    expect(region('Savol matni')).not.toBeNull()
    expect(toggle().getAttribute('aria-expanded')).toBe('true')
    act(() => toggle().click())
    expect(region('Savol matni')).toBeNull()
  })

  it('A1 kun testi: tinglaşga tayangan savolda audio darhol bor, transkript oşkor emas', () => {
    question('a1-ex-t2-05')
    const audio = region('Savol audiosi')
    expect(audio).not.toBeNull()
    const task = getBundle('A1').listening.find((l) => l.id === 'a1-l2-audio-01')!
    for (const line of task.audio.transcript) expect(host?.textContent).not.toContain(line.text)
  })

  it('manba sahifaning özida bölsa, takrorlanmaydi', () => {
    question('a1-ex-t2-04', true)
    expect(host?.querySelector('button[aria-expanded]')).toBeNull()
  })

  it('parçasi savolning özida bölgan savolda qöşimça tugma çiqmaydi', () => {
    const withExcerpt = diagnosticTest.exercises.find((e) => 'passageExcerpt' in e && e.passageExcerpt)!
    question(withExcerpt.id)
    expect(host?.textContent).toContain((withExcerpt as { passageExcerpt: string }).passageExcerpt)
    expect(host?.querySelector('button[aria-expanded]')).toBeNull()
  })
})
