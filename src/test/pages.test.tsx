/**
 * Sahifa darajasidagi regressiyalar (haqiqiy komponentlar + store, soxta soat).
 */
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useEffect, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aiRuntimeEnabled } from '../lib/ai'
import { BET_COST_GEMS, BET_DAYS, BET_STREAK_DAYS, BET_WIN_GEMS } from '../lib/gameConfig'
import { StoreProvider } from '../lib/store'
import { useStore } from '../lib/storeContext'
import { choicesOf } from '../components/exercise/helpers'
import { getBundle } from '../content'
import { emptyData, emptyGame, todayKey } from '../lib/types'
import MockExam from '../pages/MockExam'
import Onboarding from '../pages/Onboarding'
import Settings from '../pages/Settings'
import Speaking from '../pages/Speaking'
import Writing from '../pages/Writing'

/** Store'ga bog'liq komponent har render bo'lganda chaqiriladi. */
const probeRendered = vi.fn()

/** Store holatini test uchun ko'rinadigan qiluvchi kichik "zond". */
function Probe() {
  const { data, dayProgress, actions } = useStore()
  probeRendered()
  return (
    <>
      <output data-testid="today-seconds">{data.activity[todayKey()]?.seconds ?? 0}</output>
      <output data-testid="day-progress">{dayProgress.doneMin}</output>
      <output data-testid="writing-count">{data.writing.length}</output>
      <output data-testid="onboarded">{data.onboardedAt === null ? 'no' : 'yes'}</output>
      <output data-testid="gems">{data.game.gems}</output>
      <output data-testid="bet">{data.game.bet ? `${data.game.bet.startDay}:${data.game.bet.gems}` : 'yoq'}</output>
      <button type="button" onClick={() => actions.startTimer('probe-session', 'reading')}>
        probe-start-timer
      </button>
    </>
  )
}

const UID = 'u-page'

function renderPage(page: ReactNode) {
  return render(
    <MemoryRouter>
      <StoreProvider userId={UID}>
        {page}
        <Probe />
      </StoreProvider>
    </MemoryRouter>,
  )
}

/** Soxta soatni surib, kutilayotgan promise/effektlarni bajarish. */
const advance = async (ms = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 10, 3, 10, 0, 0))
  // Audio manifesti yo'q — sahifa soxta pleyer ko'rsatmasligi kerak.
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404, json: async () => ({}) })))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const finishExam = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Imtihonni yakunlaş' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ha, yakunlaş' }))
}

describe('Mock imtihon — kundalik hisobga faqat oçiq turgan bölim vaqti yoziladi', () => {
  it('erta yakunlansa oçilmagan bölimlar vaqt olmaydi (eski: har biri butun vaqtni olardi)', async () => {
    renderPage(<MockExam />)
    await advance()
    fireEvent.click(screen.getByRole('button', { name: 'Imtihonni boşlaş' }))
    await advance(5 * 60_000)
    finishExam()
    await advance()
    expect(screen.getByTestId('today-seconds')).toHaveTextContent('300')
    // Javob berilmagan bölim 0% yoki "zaif" emas — açiq aytiladi
    expect(screen.getAllByText('Javob berilmagan')).toHaveLength(4)
    expect(screen.queryByText('0%')).toBeNull()
    expect(screen.getByText('Zaif:').parentElement).toHaveTextContent('hali aniqlanmadi')
  })

  it('böş yoziş javobi saqlanmaydi (soxta past ball dalili qöşilmaydi)', async () => {
    renderPage(<MockExam />)
    await advance()
    fireEvent.click(screen.getByRole('button', { name: 'Imtihonni boşlaş' }))
    fireEvent.click(screen.getByRole('button', { name: 'Writing' }))
    await advance()
    fireEvent.click(screen.getByRole('button', { name: 'Javobsiz yakunlaş' }))
    await advance()
    expect(screen.getByTestId('writing-count')).toHaveTextContent('0')
  })

  it('bölimlar orasida ötiş vaqtni ikki marta yozmaydi va bölim taymerini qayta boşlamaydi', async () => {
    renderPage(<MockExam />)
    await advance()
    fireEvent.click(screen.getByRole('button', { name: 'Imtihonni boşlaş' }))
    await advance(2 * 60_000) // Reading: 2 daq
    fireEvent.click(screen.getByRole('button', { name: 'Listening' }))
    await advance(60_000) // Listening: 1 daq
    fireEvent.click(screen.getByRole('button', { name: 'Reading' }))
    await advance(1000)
    // Reading 15 daqiqalik: 2 daq 1 s sarflangan → 12:59 qoldi (boshidan 15:00 emas)
    expect(screen.getByText('⏱ 12:59')).toBeInTheDocument()
    await advance(59_000)
    finishExam()
    await advance()
    expect(screen.getByTestId('today-seconds')).toHaveTextContent('240')
  })
})

describe('Mock imtihon — xatolar tahlili', () => {
  it('ESKI BUG: xato tanlangan «Not Given» örniga çiziqça çiqardi', async () => {
    renderPage(<MockExam />)
    await advance()
    fireEvent.click(screen.getByRole('button', { name: 'Imtihonni boşlaş' }))
    await advance()
    const check = () => fireEvent.click(screen.getByRole('button', { name: /Tekşiriş/ }))
    // 1-savol: töğri javob. Variantlar ekranda aralaştirilgan, şuning uçun matnidan topiladi.
    const q = getBundle('A1').mockExam!.sections[0]!.exercises![0]!
    const right = choicesOf(q).find((c) => c.right)!
    fireEvent.click(screen.getAllByRole('radio').find((r) => r.textContent!.includes(right.label))!)
    check()
    fireEvent.click(screen.getByRole('button', { name: /^(Davom etiş|Tuşundim)$/ }))
    fireEvent.click(screen.getByRole('radio', { name: /Not Given/ })) // 2-savol, kaliti True
    check()
    finishExam()
    await advance()
    expect(screen.getByText(/Sizning javobingiz:/)).toHaveTextContent('Sizning javobingiz: Not Given · Töğri: True')
  })
})

describe('Mock imtihon — Yoziş va Gapiriş natijasi', () => {
  const EMAIL =
    'Dear Miss Sarah, last weekend I visited my grandparents in Samarkand and we cooked plov together. It was delicious. ' +
    'Now I am doing my homework because I have a test. Can we have the next lesson on Friday at five? Best wishes, Malika'
  const DAY = 'I usually wake up at six and I go to school by bus. I am happy because my friends are there. In the evening I can help my mother.'
  const open = async (name: string) => {
    fireEvent.click(screen.getByRole('button', { name }))
    await advance()
  }
  const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
  const row = (skill: string) => screen.getByText(skill, { selector: 'b' }).parentElement!

  it('ESKI BUG: yozilgan javob «0/0 javob, — ball» bölib çiqardi — endi baholanadi, saqlaş bosilmasa ham', async () => {
    renderPage(<MockExam />)
    await advance()
    await open('Imtihonni boşlaş')
    await open('Writing')
    type('Imtihon javobi', EMAIL)
    await open('Speaking') // bölimni yakunlamasdan ötildi — matn yöqolmasligi kerak
    type('Gapiriş bölimi javobi', DAY)
    await open('Writing')
    expect(screen.getByLabelText('Imtihon javobi')).toHaveValue(EMAIL)
    finishExam()
    await advance()
    expect(screen.getByTestId('writing-count')).toHaveTextContent('1')
    for (const skill of ['Yoziş', 'Gapiriş']) {
      expect(row(skill)).toHaveTextContent('1/1 javob')
      expect(row(skill)).toHaveTextContent(/\d+ ball/)
    }
    expect(screen.getByText('Yoziş: javobingiz tahlili')).toBeInTheDocument()
    expect(screen.getByText('Gapiriş: javobingiz tahlili')).toBeInTheDocument()
    // Gapiriş umumiy ballga kirmaydi, javobsiz bölimlar oçiq aytiladi
    expect(screen.getByText(/Umumiy ball: Yoziş bölimi böyiça/)).toHaveTextContent('Baholanmagan: Öqiş, Tinglaş.')
  })

  it('vaqt tugasa yozilgan matn saqlanib qoladi va baholanadi', async () => {
    renderPage(<MockExam />)
    await advance()
    await open('Imtihonni boşlaş')
    await open('Writing')
    type('Imtihon javobi', EMAIL)
    await advance(20 * 60_000 + 1000)
    expect(screen.queryByLabelText('Imtihon javobi')).toBeNull()
    finishExam()
    await advance()
    expect(row('Yoziş')).toHaveTextContent(/\d+ ball/)
  })

  it('oxirgi bölimdan keyin ötkazib yuborilgan bölimga qaytadi, hammasi tugagaç natija taklif qilinadi', async () => {
    renderPage(<MockExam />)
    await advance()
    await open('Imtihonni boşlaş')
    await open('Speaking')
    await open('Javobsiz yakunlaş')
    expect(screen.getByRole('button', { name: 'Reading' })).toHaveAttribute('aria-current', 'step')
    await advance(16 * 60_000) // Reading vaqti tugaydi → Listening
    await advance(16 * 60_000) // → Writing
    await open('Javobsiz yakunlaş')
    await open('Natijani köriş')
    await open('Ha, yakunlaş')
    expect(screen.getByText('Imtihon natijasi')).toBeInTheDocument()
  })

  it('javobi körsatilgan savol bölimga qaytganda qayta oçilmaydi; xato daftarga tuşadi', async () => {
    const seen = vi.fn()
    function Spy() {
      const { data } = useStore()
      useEffect(() => {
        seen(data.attempts)
      }, [data.attempts])
      return null
    }
    renderPage(<><MockExam /><Spy /></>)
    await advance()
    await open('Imtihonni boşlaş')
    fireEvent.click(screen.getAllByRole('radio')[0]!) // xato javob
    fireEvent.click(screen.getByRole('button', { name: /Tekşiriş/ }))
    await advance()
    expect(seen).toHaveBeenLastCalledWith([expect.objectContaining({ source: 'mock_exam', correct: false })])
    await open('Listening')
    await open('Reading')
    expect(screen.queryByText('What does Tom do on Sundays?')).toBeNull()
    expect(screen.getByText('The bookshop opens at 9:00 in the morning.')).toBeInTheDocument()
  })

  it('mikrofon: aytilgan gaplar matnga tuşadi va ovozli javob deb baholanadi', async () => {
    interface Rec { onresult: (e: unknown) => void; onend: () => void; continuous: boolean }
    const started: Rec[] = []
    vi.stubGlobal(
      'webkitSpeechRecognition',
      class {
        onresult = () => {}
        onend = () => {}
        continuous = false
        start() {
          started.push(this)
        }
        stop() {
          this.onend()
        }
      },
    )
    renderPage(<MockExam />)
    await advance()
    await open('Imtihonni boşlaş')
    await open('Speaking')
    await open('Gapirişni boşlaş')
    expect(started[0]!.continuous).toBe(true)
    await advance(30_000)
    act(() => started[0]!.onresult({ resultIndex: 0, results: [{ 0: { transcript: DAY }, isFinal: true }] }))
    await open('Töxtatiş')
    expect(screen.getByLabelText('Gapiriş bölimi javobi')).toHaveValue(DAY)
    finishExam()
    await advance()
    expect(screen.getByText(/^Ravonlik:/)).toHaveTextContent(/Ravonlik: \d\/5/)
  })
})

describe('Yozma va oğzaki iş — hozirgi darajadan boşqa darajaniki ham tahlil qilinadi', () => {
  it('A1 öquvçisi A0 topşiriğini bajarsa izoh çiqadi', async () => {
    const seen: unknown[] = []
    function Send() {
      const { data, actions } = useStore()
      return (
        <button
          type="button"
          onClick={() => {
            seen.push(data.settings.currentLevel)
            seen.push(actions.addWriting(getBundle('A0').writing[0]!.id, 'Hello! My name is Dilnoza. I am from Samarkand.', 60, null).analysis)
            seen.push(actions.addSpeaking({ taskId: getBundle('A0').speaking[0]!.id, transcript: null, engine: 'none', durationSec: 0, audioStored: false, textAnswer: 'My name is Dilnoza.' }).analysis)
          }}
        >
          yuboriş
        </button>
      )
    }
    renderPage(<Send />)
    await advance()
    fireEvent.click(screen.getByRole('button', { name: 'yuboriş' }))
    expect(seen[0]).toBe('A1')
    expect(seen[1]).not.toBeNull()
    expect(seen[2]).not.toBeNull()
  })
})

describe('Yoziş — AI ulanmagan bölsa "AI" deb körsatilmaydi', () => {
  it('standart sozlamada (AI bayroği yoqiq, internet bor) tahlil "qoidaviy" deb yoziladi', async () => {
    renderPage(<Writing />)
    await advance()
    expect(screen.getByText(/qoidalar böyiça dastur \(sun’iy intellekt emas\) tekşiradi/)).toBeInTheDocument()
    expect(screen.queryByText(/\+ AI/)).toBeNull()
  })

  it('soliştiriş paneli: bitta javobda yöq, ikkitada oçiladi va yopiladi', async () => {
    renderPage(<Writing />)
    await advance()
    const write = async (text: string) => {
      fireEvent.change(screen.getByLabelText('Yoziş maydoni'), { target: { value: text } })
      fireEvent.click(screen.getByRole('button', { name: 'Tahlil qiliş' }))
      await advance()
    }
    await write('Hello! My name is Aziz. I am a student.')
    // ESKI BUG: bitta javob o'zi bilan solishtirilib turardi
    expect(screen.queryByText('Eski javob')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Oldingi javob bilan soliştiriş' })).toBeNull()

    await write('Hello! My name is Aziz. I am a student and I like my school because my teacher is kind.')
    expect(screen.queryByText('Eski javob')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Oldingi javob bilan soliştiriş' }))
    expect(screen.getByText('Eski javob')).toBeInTheDocument()
    // ESKI BUG: "yopish" paneli yopmasdi
    fireEvent.click(screen.getByRole('button', { name: 'Soliştirişni yopiş' }))
    expect(screen.queryByText('Eski javob')).toBeNull()
  })

  it('ESKI BUG: dars oxiridagi «Endi özingiz yozing» dan keyin yoziş maydoni oçilmasdi — endi oçiladi va saqlanadi', async () => {
    renderPage(<Writing />)
    await advance()
    fireEvent.click(screen.getByRole('button', { name: 'Darsni boşlaş' }))
    await advance()
    // Dars ichidagi barça plitkali maşqlarni ötkazib yuboramiz (mazmuni bu
    // testga daxlsiz — faqat oxirgi qadamga yetiş kerak).
    for (let guard = 0; guard < 50; guard++) {
      if (screen.queryByText('Endi özingiz yozing')) break
      const skip = screen.queryByRole('button', { name: 'Ötkazib yuboriş' })
      if (skip) {
        fireEvent.click(skip)
        await advance()
        continue
      }
      const advanceBtn = screen.queryByRole('button', { name: /^(Davom etiş|Tuşundim)$/ })
      if (advanceBtn) {
        fireEvent.click(advanceBtn)
        await advance()
      }
    }
    // Asl xatolik: shu yergacha yetib, hech qanday "Yoziş maydoni" yoq edi —
    // dars shu zahoti tugardi va foydalanuvçi "..." o'rniga söz yoza olmasdi.
    const textarea = screen.getByLabelText('Yoziş maydoni')
    expect(textarea).toBeInTheDocument()
    fireEvent.change(textarea, {
      target: {
        value:
          'Hello! My name is Aziza and I am a student. I am twelve years old and I live in Tashkent with my family. I like my school very much because my teacher is kind and funny.',
      },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Yuboriş' }))
    await advance()
    expect(screen.getByTestId('writing-count')).toHaveTextContent('1')
    // Saqlangani tasdiqlangandan keyin darsni yakunlaymiz.
    fireEvent.click(screen.getByRole('button', { name: 'Davom etiş' }))
    await advance()
  })

  it('"ulangan" faqat VITE_AI_ENABLED=true + foydalanuvçi bayroği + internet + Supabase bölganda', () => {
    expect(aiRuntimeEnabled(true, true, true)).toBe(false)
    vi.stubEnv('VITE_AI_ENABLED', 'true')
    expect(aiRuntimeEnabled(true, true, true)).toBe(true)
    expect(aiRuntimeEnabled(false, true, true)).toBe(false)
    expect(aiRuntimeEnabled(true, false, true)).toBe(false)
    // Edge funksiya JWT talab qiladi — Supabase sozlanmagan bo'lsa AI yo'q
    expect(aiRuntimeEnabled(true, true, false)).toBe(false)
    expect(aiRuntimeEnabled(true, true)).toBe(false)
  })
})

describe('Onboarding — diagnostikani ötkazib yuboriş ham yakunlaş hisoblanadi', () => {
  it('“Hozir ötkazmayman” dan keyin "sozlamalar töldirilmagan" belgisi qolmaydi', async () => {
    renderPage(<Onboarding />)
    await advance()
    expect(screen.getByTestId('onboarded')).toHaveTextContent('no')
    fireEvent.click(screen.getByRole('button', { name: 'Davom etiş' })) // maqsadlar
    fireEvent.click(screen.getByRole('button', { name: 'Davom etiş' })) // kundalik reja
    fireEvent.click(screen.getByRole('button', { name: /Hozir ötkazmayman/ }))
    await advance()
    expect(screen.getByTestId('onboarded')).toHaveTextContent('yes')
  })

  it('ESKI BUG: izoh ustiga bosilsa daraja A0 ga özgarib ketardi', async () => {
    renderPage(<Onboarding />)
    await advance()
    const current = screen.getByRole('group', { name: 'Hozirgi darajangiz' })
    fireEvent.click(screen.getByText(/Işonçsiz bölsangiz/))
    expect(within(current).getAllByRole('button', { pressed: true })).toHaveLength(1)
    expect(within(current).getByRole('button', { pressed: true })).toHaveTextContent('A1')
  })
})

describe('Store — sarlavhadagi kunlik progress va keraksiz renderlar', () => {
  it('kunlik progress bugungi BUTUN vaqtni körsatadi (eski: faqat joriy taymer)', async () => {
    const seeded = {
      ...emptyData(UID),
      onboardedAt: 1,
      activity: { [todayKey()]: { date: todayKey(), seconds: 1200, attempts: 2, correct: 2, newWords: 0, reviewedWords: 0, skills: { reading: 1200 } } },
    }
    localStorage.setItem(`aea:data:${UID}`, JSON.stringify(seeded))
    renderPage(<div />)
    await advance()
    expect(screen.getByTestId('day-progress')).toHaveTextContent('20')
    fireEvent.click(screen.getByRole('button', { name: 'probe-start-timer' }))
    await advance(2 * 60_000)
    expect(screen.getByTestId('day-progress')).toHaveTextContent('22')
  })

  it('taymer yurmaganda ilova har soniyada qayta çizilmaydi', async () => {
    // act() bitta qadamdagi bir nechta yangilanishni bitta renderga jamlaydi —
    // shuning uchun soniyama-soniya suriladi.
    const seconds = async (n: number) => {
      for (let i = 0; i < n; i++) await advance(1000)
    }
    renderPage(<div />)
    await advance()
    const renders = () => probeRendered.mock.calls.length
    const idle = renders()
    await seconds(5)
    expect(renders()).toBe(idle)
    fireEvent.click(screen.getByRole('button', { name: 'probe-start-timer' }))
    const running = renders()
    await seconds(3)
    expect(renders()).toBeGreaterThanOrEqual(running + 3)
  })
})

describe('Gapiriş — mikrofonsiz matnli javob ham tahlil qilinadi', () => {
  it('matnli javob saqlanadi, baholanadi va ravonlik "—" deb körsatiladi', async () => {
    renderPage(<Speaking />)
    await advance()
    fireEvent.change(screen.getByLabelText('Matnli javob'), {
      target: {
        value:
          'I am twelve years old. I usually go to school by bus because it is far. I can read and write English. ' +
          'Yesterday I went to the park with my friends and we played football.',
      },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Saqlaş va tahlil' }))
    await advance()
    expect(screen.getByText(/Javob saqlandi va tahlil qilindi/)).toBeInTheDocument()
    expect(screen.getByText('Hajm')).toBeInTheDocument()
    expect(screen.getByText('Ravonlik').nextElementSibling).toHaveTextContent('—')
  })
  it('SpeechRecognition yöq brauzerda (jsdom ~ Safari/Firefox) oldindan oçiq aytiladi', async () => {
    renderPage(<Speaking />)
    await advance()
    expect(screen.getByText(/Bu brauzer nutqni matnga aylantirmaydi/)).toBeInTheDocument()
  })
})

/* Garov ("Double or Nothing") — telefon `SettingsFragment`i bilan BIR XIL
   kirish nuqtasi. Test 2026-11-08 qo'shildi: tugma paydo bo'lgach, uning
   HAQIQIY ish-ijarasi (gem yechishi, garov ochilishi, rad etilsa SABAB)
   avtomatik tekshiruvda yo'q edi. Sonlar `gameConfig`dan olinadi — test
   ham ularni import qiladi, shuning uchun son o'zgarsa test ham yuguradi. */
describe('Sozlama — «Double or Nothing» garovi (mobil SettingsFragment bilan bir xil)', () => {
  const betButton = () => screen.getByRole('button', { name: /Garov:.*gem tikib/ })

  /** `gems` gem bilan saqlangan holatdan Sozlamani ochish. */
  const openSettings = async (gems: number) => {
    const seeded = { ...emptyData(UID), onboardedAt: 1, game: { ...emptyGame(), gems } }
    localStorage.setItem(`aea:data:${UID}`, JSON.stringify(seeded))
    renderPage(<Settings />)
    await advance()
    expect(screen.getByTestId('gems')).toHaveTextContent(String(gems))
  }

  it('gem yetarli bölsa: garov tikiladi, gem yeçiladi va oçiq garov körsatiladi', async () => {
    await openSettings(BET_COST_GEMS)
    expect(screen.getByTestId('bet')).toHaveTextContent('yoq')
    // `findByText` bu faylda ishlamaydi: soxta soatda kutish oldinga
    // surilmaydi. Banner esa tugma bosilganda SINKRON qo'yiladi
    // (`setBetMsg`) — `fireEvent.click` uni bir React qadamida joylaydi.
    fireEvent.click(betButton())
    expect(screen.getByText(`Garov tikildi — ${BET_COST_GEMS} gem sarflandi.`)).toBeInTheDocument()
    expect(screen.getByTestId('gems')).toHaveTextContent('0')
    expect(screen.getByTestId('bet')).toHaveTextContent(`${todayKey()}:${BET_COST_GEMS}`)
    expect(screen.getByText(`Garov oçiq: ${todayKey()} kunidan ${BET_COST_GEMS} gem tikilgan`)).toBeInTheDocument()
  })

  it('gem yetmasa: garov tikilmaydi va SABAB oçiq yoziladi (son ixtir qilinmaydi)', async () => {
    await openSettings(BET_COST_GEMS - 1)
    fireEvent.click(betButton())
    expect(screen.getByText(`Garov uçun ${BET_COST_GEMS} gem kerak.`)).toBeInTheDocument()
    expect(screen.getByTestId('gems')).toHaveTextContent(String(BET_COST_GEMS - 1))
    expect(screen.getByTestId('bet')).toHaveTextContent('yoq')
  })

  it('şartlar matni `gameConfig` sonlari bilan yoziladi (ixtira son yöq)', async () => {
    await openSettings(0)
    expect(betButton().textContent).toBe(
      `Garov: ${BET_COST_GEMS} gem tikib, zanjirni ${BET_STREAK_DAYS} kunga uzaytirsak ${BET_WIN_GEMS} gem qaytadi`,
    )
    expect(screen.getByText(new RegExp(`${BET_DAYS} kun ötsa va zanjir kamida ${BET_STREAK_DAYS} kunga`))).toBeInTheDocument()
  })
})
