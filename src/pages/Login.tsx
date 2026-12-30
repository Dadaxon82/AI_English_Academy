import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Card, Field, InfoBanner, inputCls } from '../components/ui'
import { Hero } from '../components/Art'
import { uiArt } from '../lib/art'
import { getSupabase, localGuestId, safeErrorMessage, supabaseConfigured, type AuthState } from '../lib/supabase'
import { NEW_PASSWORD_MIN, authRedirectUrl, requestPasswordReset, validateNewPassword } from '../lib/auth'

export default function Login({ onAuth, authState, linkError = null }: { onAuth: (s: AuthState) => void; authState: AuthState; linkError?: string | null }) {
  const nav = useNavigate()
  // Mehmon «Röyxatdan ötiş» taklifidan kelsa — darhol röyxatdan ötiş formasi.
  const wanted = (useLocation().state as { mode?: string } | null)?.mode
  const [mode, setMode] = useState<'sign-in' | 'sign-up' | 'reset'>(wanted === 'sign-up' && supabaseConfigured ? 'sign-up' : 'sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(linkError)
  const [notice, setNotice] = useState<string | null>(null)
  const [resetSent, setResetSent] = useState(false)

  // allaqachon kirilgan bo'lsa — dashboardga
  useEffect(() => {
    if (authState.kind === 'signed-in') nav('/dashboard', { replace: true })
  }, [authState, nav])

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(null)
    setNotice(null)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setErr('Email manzil notöğri körinmoqda.')
      return
    }
    setBusy(true)
    const res = await requestPasswordReset(email)
    setBusy(false)
    if (res.ok) setResetSent(true)
    else setErr(res.reasonUz)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(null)
    setNotice(null)
    const sb = await getSupabase().catch(() => undefined)
    if (sb === undefined) {
      setErr('Internet aloqasi yöq. Ulanişni tekşiring.')
      return
    }
    if (!sb) {
      setErr('Hisob xizmati hozir ulanmagan. “Mehmon sifatida davom etiş” tugmasidan foydalaning.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setErr('Email manzil notöğri körinmoqda.')
      return
    }
    // Kiriş — eski (6 belgili) parollar ham işlaydi; yangi hisob — kuçliroq talab.
    const pwErr = mode === 'sign-up' ? validateNewPassword(password) : password.length < 6 ? 'Parol kamida 6 belgi bölişi kerak.' : null
    if (pwErr) {
      setErr(pwErr)
      return
    }
    setBusy(true)
    try {
      if (mode === 'sign-up') {
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name: name }, emailRedirectTo: authRedirectUrl() } })
        if (error) throw error
        if (!data.session) {
          setNotice('Hisob yaratildi. Emailingizdagi tasdiq havolasini oçing, söng qaytadan kiring.')
          setMode('sign-in')
        } else {
          onAuth({ kind: 'signed-in', userId: data.user!.id, email: data.user!.email ?? null })
        }
      } else {
        const { data, error } = await sb.auth.signInWithPassword({ email, password })
        if (error) throw error
        onAuth({ kind: 'signed-in', userId: data.user.id, email: data.user.email ?? null })
      }
    } catch (e2) {
      setErr(safeErrorMessage(e2))
    } finally {
      setBusy(false)
    }
  }

  const guest = () => {
    onAuth({ kind: 'local-only', userId: localGuestId() })
    nav('/onboarding')
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2 bg-[var(--bg)]">
      <header className="relative overflow-hidden h-56 sm:h-72 lg:h-auto" style={{ background: `url(${uiArt('scene-wide-day.svg')}) bottom / cover` }}>
        <Hero name="boy-wave" className="absolute inset-x-0 mx-auto bottom-2 lg:bottom-[18%] h-52 sm:h-64 lg:h-[26rem]" alt="AI English Academy qahramoni" />
      </header>
      <div className="grid content-center px-4 py-5">
        <div className="grid gap-4 w-full max-w-md mx-auto">
          <div className="text-center grid gap-1">
            <h1 className="text-3xl font-black">
              <span className="text-[var(--info-text)]">AI English</span> <span className="text-[var(--title)]">Academy</span>
            </h1>
            <p className="font-bold muted">Ingliz tilini özbek tilida, noldan C1 gaça örganing.</p>
          </div>
          {!supabaseConfigured && (
            <InfoBanner tone="warn">
              Hisob xizmati hozir ulanmagan. Mehmon sifatida davom eting: natijalar şu qurilmada saqlanadi.
            </InfoBanner>
          )}

          <Card>
            {mode === 'reset' ? (
              <form onSubmit={submitReset} className="grid gap-3.5">
                <h2 className="text-lg font-bold">Parolni tiklaş</h2>
                {resetSent ? (
                  <>
                    <InfoBanner>
                      Agar <b>{email}</b> manzili röyxatdan ötgan bölsa, oğa parolni tiklaş havolasi yuborildi.
                      Emailingizni (shu jumladan spam papkasini) tekşiring.
                    </InfoBanner>
                    <Button type="button" variant="secondary" size="lg" onClick={() => setMode('sign-in')}>
                      Kirişga qaytiş
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="text-sm muted -mt-1">Hisobingizga bog'langan emailni kiriting — parolni tiklaş havolasini yuboramiz.</p>
                    <Field label="Email" htmlFor="reset-email">
                      <input
                        id="reset-email"
                        className={inputCls}
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        required
                        autoFocus
                        placeholder="siz@example.com"
                      />
                    </Field>
                    {err && <InfoBanner tone="warn">{err}</InfoBanner>}
                    <Button type="submit" busy={busy} size="lg" disabled={!supabaseConfigured}>
                      Tiklaş havolasini yuboriş
                    </Button>
                    <button type="button" className="justify-self-center text-sm underline muted" onClick={() => setMode('sign-in')}>
                      Kirişga qaytiş
                    </button>
                  </>
                )}
              </form>
            ) : (
              <form onSubmit={submit} className="grid gap-3.5">
                <div className="flex gap-1.5 p-1 rounded-xl bg-[var(--panel-2)]">
                  {(['sign-in', 'sign-up'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      aria-pressed={mode === m}
                      className={`flex-1 min-h-11 rounded-lg text-sm font-extrabold ${mode === m ? 'bg-[var(--panel)] shadow-sm' : 'muted'}`}
                    >
                      {m === 'sign-in' ? 'Kiriş' : "Röyxatdan ötiş"}
                    </button>
                  ))}
                </div>

                {mode === 'sign-up' && (
                  <Field label="Ism" htmlFor="login-name">
                    <input id="login-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Sardor" />
                  </Field>
                )}
                <Field label="Email" htmlFor="login-email">
                  <input id="login-email" className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required placeholder="siz@example.com" />
                </Field>
                <Field label="Parol" htmlFor="login-pass" hint={mode === 'sign-up' ? `Kamida ${NEW_PASSWORD_MIN} belgi, harf va raqam bilan` : undefined}>
                  <input id="login-pass" className={inputCls} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} required minLength={mode === 'sign-up' ? NEW_PASSWORD_MIN : 6} />
                </Field>
                {mode === 'sign-in' && supabaseConfigured && (
                  <button
                    type="button"
                    className="justify-self-end -my-2 text-sm font-bold min-h-11 text-[var(--info-text)]"
                    onClick={() => {
                      setErr(null)
                      setNotice(null)
                      setResetSent(false)
                      setMode('reset')
                    }}
                  >
                    Parolni unutdingizmi?
                  </button>
                )}

                {err && <InfoBanner tone="warn">{err}</InfoBanner>}
                {notice && <InfoBanner>{notice}</InfoBanner>}

                <Button type="submit" busy={busy} size="lg" disabled={!supabaseConfigured}>
                  {mode === 'sign-in' ? 'Kiriş' : 'Hisob yaratiş'}
                </Button>
                <Button type="button" onClick={guest} size="lg" className="btn-amber">
                  Mehmon sifatida davom etiş
                </Button>
                {supabaseConfigured && (
                  <p className="text-xs muted text-center -mt-1">Mehmonga A0.1 va A1.1 bölimlari oçiq. Hisob şart emas: natija şu qurilmada saqlanadi.</p>
                )}
              </form>
            )}
          </Card>

          <div className="grid gap-2 text-center">
            {authState.kind === 'local-only' && (
              // Mavjud hisob — o'qishni davom ettirish (onboarding'ni qayta boshlamaydi;
              // tugallanmagan bo'lsa Dashboard o'zi taklif qiladi).
              <Button variant="secondary" onClick={() => nav('/dashboard')}>
                Darslarga qaytiş
              </Button>
            )}
            <p className="text-xs muted">Natijalaringizni faqat siz körasiz. Hisobni sozlamalardan öçirsa böladi.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
