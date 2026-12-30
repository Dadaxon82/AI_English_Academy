/**
 * "Mobil ilova" bloki — PWA'ni bosh ekranga o'rnatish.
 *
 * Talab: tugma faqat brauzer haqiqatan o'rnatish oynasini bera olganda
 * ko'rsatiladi (dekorativ tugma yo'q), aks holda yo'riqnoma; ilova sifatida
 * ochilganda blok umuman yo'q.
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MobileApp from '../pages/MobileApp'

/** O'rnatish holati modul darajasida — har test toza nusxa bilan. */
async function freshCard() {
  vi.resetModules()
  const install = await import('../lib/install')
  const { default: InstallAppCard } = await import('../components/InstallAppCard')
  install.initInstallPrompt()
  return InstallAppCard
}

/** Brauzerning `beforeinstallprompt` hodisasi (Chrome/Edge) taqlidi. */
function firePrompt(outcome: 'accepted' | 'dismissed') {
  const prompt = vi.fn(() => Promise.resolve())
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt,
    userChoice: Promise.resolve({ outcome, platform: 'web' }),
  })
  act(() => {
    window.dispatchEvent(event)
  })
  return { event, prompt }
}

const installButton = () => screen.queryByRole('button', { name: 'Ilovani örnatiş' })

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  // navigator ustiga qo'yilgan qiymat o'chirilsa, jsdom'ning asl qiymati qaytadi
  Reflect.deleteProperty(navigator, 'userAgent')
})

describe('Saytni ilova qilib örnatiş (PWA örnatiş)', () => {
  it('brauzer örnatiş oynasini bermasa — tugma yöq, yöriqnoma bor', async () => {
    const InstallAppCard = await freshCard()
    render(<InstallAppCard />)
    expect(screen.getByRole('heading', { name: 'Saytni ilova qilib örnatiş' })).toBeInTheDocument()
    expect(installButton()).toBeNull()
    expect(screen.getByText(/Brauzer menyusidan/)).toBeInTheDocument()
  })

  it('iPhone’da «Boş ekranga qöşiş» yöriqnomasi', async () => {
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
      configurable: true,
    })
    const InstallAppCard = await freshCard()
    render(<InstallAppCard />)
    expect(screen.getByText(/Boş ekranga qöşiş/)).toBeInTheDocument()
    expect(installButton()).toBeNull()
  })

  it('ilova sifatida (standalone) oçilganda blok körsatilmaydi', async () => {
    const real = window.matchMedia
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({ ...real(query), matches: query.includes('standalone') }))
    const InstallAppCard = await freshCard()
    const { container } = render(<InstallAppCard />)
    expect(container).toBeEmptyDOMElement()
  })

  it('örnatiş oynasi bölsa tugma işlaydi; rad etilsa izoh çiqadi', async () => {
    const InstallAppCard = await freshCard()
    render(<InstallAppCard />)
    expect(installButton()).toBeNull()
    const { event, prompt } = firePrompt('dismissed')
    expect(event.defaultPrevented).toBe(true) // brauzerning o'z banneri o'rniga bizning tugma
    fireEvent.click(installButton()!)
    expect(await screen.findByText(/Örnatiş bekor qilindi/)).toBeInTheDocument()
    expect(prompt).toHaveBeenCalledTimes(1)
    expect(installButton()).toBeNull() // hodisa bir martalik
  })

  it('örnatiş qabul qilinsa «Örnatildi» holati', async () => {
    const InstallAppCard = await freshCard()
    render(<InstallAppCard />)
    firePrompt('accepted')
    fireEvent.click(installButton()!)
    expect(await screen.findByText('Örnatildi')).toBeInTheDocument()
    expect(installButton()).toBeNull()
  })

  it('Android’da «Mobil ilova» sahifasida APK bilan birga örnatiş bloki ham bor', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 403, json: async () => [] })))
    render(<MobileApp />)
    expect(await screen.findByRole('heading', { name: 'Saytni ilova qilib örnatiş' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'APK yuklab oliş' })).toBeInTheDocument()
  })
})
