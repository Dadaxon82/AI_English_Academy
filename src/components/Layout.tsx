/**
 * Sayt qobiği: beş asosiy bölim (telefonda pastda, kompyuterda çapda), kompyuterda öng ustun.
 * Dars ekranida menyu yöq. Qolgan sahifalar «Maşq» va «Profil» ichidan oçiladi.
 */
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { usePref } from '../lib/prefs'
import { useStore } from '../lib/storeContext'
import { MOTION, motionVars } from '../lib/motionManifest'
import { startApkDownload } from '../lib/apk'
import { Ic } from './Art'
import { type IcName } from '../lib/art'
import Hud from './Hud'
import { MascotAvatar } from './Mascot'
import Rail from './Rail'

const TABS: { to: string; label: string; ic: IcName; owns: string[] }[] = [
  { to: '/dashboard', label: 'Yöl', ic: 'pin', owns: ['/path', '/sections', '/day', '/lang'] },
  {
    to: '/practice',
    label: 'Maşq',
    ic: 'dumb',
    owns: ['/grammar', '/reading', '/listening', '/writing', '/speaking', '/pronunciation', '/dialogues', '/conversation', '/shorts', '/quick', '/community', '/mock-exam', '/errors'],
  },
  { to: '/vocabulary', label: 'Luğat', ic: 'abc', owns: [] },
  { to: '/league', label: 'Liga', ic: 'cup', owns: [] },
  { to: '/profile', label: 'Profil', ic: 'user', owns: ['/today', '/progress', '/support', '/admin', '/onboarding', '/login', '/settings', '/mobile-app'] },
]
/** Kompyuterda çap ustun pastidagi bandlar (telefonda Profil içida). */
const EXTRA = [
  { to: '/mobile-app', label: 'Mobil ilova', icon: 'M12 4v11m-5-5 5 5 5-5M5 20h14', onClick: startApkDownload },
  { to: '/settings', label: 'Sozlamalar', icon: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm0-6v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.2 2.2m8.4 8.4 2.2 2.2m0-12.8-2.2 2.2m-8.4 8.4-2.2 2.2', onClick: undefined },
]

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`)
/** Töliq ekranli sahifalar: dars, harf darsi, kiriş va daraja tanlaş. */
const isFocus = (path: string) => /^\/((lesson|alphabet)\/|login$|onboarding$)/.test(path)

function useTheme(theme: 'light' | 'dark' | 'system') {
  const [resolved, setResolved] = useState<'light' | 'dark'>('light')
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const r = theme === 'system' ? (mq.matches ? 'dark' : 'light') : theme
      setResolved(r)
      document.documentElement.classList.toggle('dark', r === 'dark')
    }
    apply()
    const handler = () => theme === 'system' && apply()
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [theme])
  return resolved
}

/**
 * Harakat — ikki manba hurmat qilinadi (mobilda `Motion.enabled()` xuddi
 * shularni tekshiradi):
 *  1) foydalanuvchi sozlamasi (`settings.motionEnabled`, hisob bilan sinxron);
 *  2) brauzer/operatsion tizim so'rovi `prefers-reduced-motion: reduce`.
 *
 * Qo'shimcha ravishda manifest sonlari (`src/lib/motionManifest.ts`) `:root`ga
 * yoziladi — CSS o'zgaruvchilari shu yerda jonli yangilanadi, shuning uchun
 * "byudjet" matnda yozilgan bezak emas, haqiqatan ishlatiladi.
 */
function useMotion(settingEnabled: boolean) {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => {
      const allowed = settingEnabled && !mq.matches
      document.documentElement.classList.toggle('no-motion', !allowed)
      const vars = motionVars(MOTION)
      for (const [k, v] of Object.entries(vars)) document.documentElement.style.setProperty(k, v)
    }
    apply()
    const handler = () => apply()
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [settingEnabled])
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const { data, netOnline } = useStore()
  useTheme(data.settings.theme)
  useMotion(data.settings.motionEnabled)
  const textSize = usePref('text')
  const contrast = usePref('contrast') === '1'
  useEffect(() => {
    document.documentElement.style.fontSize = textSize === '100' ? '' : `${textSize}%`
    document.documentElement.classList.toggle('contrast', contrast)
  }, [textSize, contrast])
  const path = useLocation().pathname
  const tab = TABS.find((t) => under(path, t.to) || t.owns.some((o) => under(path, o)))
  const main = tab?.to === path

  // Yangi sahifa tepadan boşlansin (yöl xaritasi joriy darsga özi suriladi).
  useEffect(() => {
    if (path !== '/dashboard') window.scrollTo(0, 0)
  }, [path])

  if (isFocus(path)) {
    return (
      <main id="main" className="aea-focus min-h-dvh bg-[var(--bg-lesson)]">
        <div className={path === '/login' ? '' : 'mx-auto w-full max-w-3xl p-3'}>{children}</div>
      </main>
    )
  }

  const offline = !netOnline && (
    <p role="status" className="rounded-xl border px-4 py-2.5 text-sm font-bold bg-[var(--hint)] border-[var(--hint-line)] text-[var(--hint-text)]">
      Internet yöq. Natija şu qurilmada saqlanadi{data.userId.startsWith('local-') ? '.' : ', keyin özi yuboriladi.'}
    </p>
  )

  return (
    <div className="min-h-dvh lg:flex mx-auto max-w-[88rem]">
      <nav aria-label="Asosiy navigatsiya" className="hidden lg:flex flex-col gap-2 w-60 shrink-0 sticky top-0 h-dvh overflow-y-auto border-r px-4 py-5">
        <Link to="/dashboard" className="flex items-center gap-3 mb-4">
          <MascotAvatar size="lg" alt="" />
          <span className="text-lg font-black leading-tight">
            <span className="text-[var(--info-text)]">AI English</span>
            <br />
            <span className="text-[var(--title)]">Academy</span>
          </span>
        </Link>
        {TABS.map((t) => (
          <Link
            key={t.to}
            to={t.to}
            aria-current={tab === t ? 'page' : undefined}
            className={`flex items-center gap-4 min-h-13 px-4 rounded-2xl border-2 font-extrabold text-lg ${tab === t && !EXTRA.some((e) => e.to === path) ? 'bg-[var(--teal-soft)] border-[var(--teal-line)] text-[var(--teal)]' : 'border-transparent muted hover:bg-[var(--panel-2)]'}`}
          >
            <Ic name={t.ic} size={30} />
            {t.label}
          </Link>
        ))}
        <span className="flex-1" />
        {EXTRA.map((e) => (
          <NavLink
            key={e.to}
            to={e.to}
            onClick={e.onClick}
            className={({ isActive }) => `flex items-center gap-3 min-h-11 px-4 rounded-xl font-bold ${isActive ? 'bg-[var(--teal-soft)] text-[var(--teal)]' : 'muted hover:bg-[var(--panel-2)]'}`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={e.icon} />
            </svg>
            {e.label}
          </NavLink>
        ))}
      </nav>

      <div className={`flex-1 min-w-0 flex gap-6 px-3 sm:px-5 ${path === '/dashboard' ? 'lg:py-5' : 'py-3 lg:py-5'}`}>
        <main id="main" className="flex-1 min-w-0 grid gap-4 content-start pb-28 lg:pb-6">
          {path !== '/dashboard' &&
            (main ? (
              <Hud className="xl:hidden" />
            ) : (
              tab && (
                <Link to={tab.to} className="justify-self-start inline-flex items-center gap-2 min-h-11 font-extrabold text-[var(--info-text)]">
                  <span aria-hidden>‹</span> {tab.label}
                </Link>
              )
            ))}
          {offline}
          {children}
        </main>
        {main && <Rail />}
      </div>

      <nav aria-label="Tez navigatsiya" className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t bg-[var(--panel)] px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
          {TABS.map((t) => (
            <Link
              key={t.to}
              to={t.to}
              aria-current={tab === t ? 'page' : undefined}
              className={`grid justify-items-center gap-0.5 py-1.5 rounded-xl border-2 text-xs font-extrabold ${tab === t ? 'bg-[var(--teal-soft)] border-[var(--teal-line)] text-[var(--teal)]' : 'border-transparent muted'}`}
            >
              <Ic name={t.ic} size={26} />
              {t.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
