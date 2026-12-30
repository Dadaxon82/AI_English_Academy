/**
 * Sozlamalar — reja, tema, AI holati, sinxronizatsiya, xavf zonasi.
 *
 * Har bir tugma haqiqiy ish bajaradi: sinxronizatsiya navigatsiyani
 * tashqariga chiqarmaydi, o'chirish ma'lumotlarni haqiqatan o'chiradi.
 */

import { setPref, useImmersion, usePref } from '../lib/prefs'
import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Chip, Field, InfoBanner, Modal, SuccessBanner, inputCls } from '../components/ui'
import { aiRuntimeEnabled } from '../lib/ai'
import { useStore } from '../lib/storeContext'
import { isWordSrs } from '../lib/learningEvents'
import { skillLabelUz, daysUntil } from '../lib/planning'
import { loadCacheMeta, loadQueue, purgeUserData } from '../lib/storage'
import { GameIcon } from '../components/icons'
import { Ic } from '../components/Art'
import SignOutButton from '../components/SignOutButton'
import ChangePasswordModal from '../components/ChangePasswordModal'
import { BET_COST_GEMS, BET_DAYS, BET_STREAK_DAYS, BET_WIN_GEMS, GOAL_GEM_REWARD, HEARTS_COST_WRONG, HEART_COMBO_STREAK, HEART_PRACTICE_REVIEWS, HEART_REFILL_MINUTES, MAX_FREEZES, XP_GOAL_TIERS } from '../lib/gameConfig'
import { supabaseConfigured, safeErrorMessage } from '../lib/supabase'
import { deleteRemoteData } from '../lib/sync'
import { LOADED_LEVELS } from '../content'
import { CEFR_LEVELS, type Skill } from '../content/types'
import type { OfflineCache } from '../lib/storage'

const SKILLS: Skill[] = ['vocabulary', 'grammar', 'reading', 'listening', 'writing', 'speaking']

/**
 * Imtihon sanasi haqida izoh — `computeAllocation` qoidasi bilan BIR XIL
 * (30 kunlik oyna), shuning uchun foydalanuvchi ko'rgan son bilan taqsimot
 * bir-biriga zid kelmaydi.
 */
function examHint(examLeft: number | null): string {
  if (examLeft === null) return 'Imtihon sanasi kiritilsa (30 kun içida) reja avtomatik moslaşadi.'
  if (examLeft < 0) return 'Sana ötib ketgan — reja özgarmaydi.'
  if (examLeft > 30) return `${examLeft} kun qoldi — 30 kundan boşlab Öqiş va Yoziş kuçaytiriladi.`
  return `${examLeft} kun qoldi — Öqiş va Yoziş kuçaytirildi.`
}

function Toggle({ label, note, checked, disabled, onChange }: { label: string; note: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-3 min-h-12 border-t pt-3 first-of-type:border-0 first-of-type:pt-0 cursor-pointer">
      <span className="flex-1 min-w-0">
        <b className="block text-sm">{label}</b>
        <span className="block text-xs font-semibold muted">{note}</span>
      </span>
      <input type="checkbox" className="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

function Segment<T extends string | number>({ label, hint, options, value, onPick }: { label: string; hint?: string; options: readonly { id: T; label: string; disabled?: boolean }[]; value: T; onPick: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="grid gap-1.5">
      <b className="text-sm">{label}</b>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((o) => (
          <button key={o.id} type="button" disabled={o.disabled} aria-pressed={o.id === value} onClick={() => onPick(o.id)} className={`seg ${o.id === value ? 'seg-on' : ''}`}>
            {o.label}
          </button>
        ))}
      </div>
      {hint && <p className="text-xs font-semibold muted">{hint}</p>}
    </div>
  )
}

export default function Settings() {
  const { data, actions, allocation, evidence, netOnline, promotion, hearts, goal, shop } = useStore()
  const s = data.settings
  const immersion = useImmersion()
  const sound = usePref('sound')
  const slow = usePref('slow')
  const captions = usePref('captions')
  const text = usePref('text')
  const contrast = usePref('contrast')

  const [queueLen, setQueueLen] = useState<number | null>(null)
  const [cache, setCache] = useState<OfflineCache | null>(null)
  const [syncMsg, setSyncMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [pwOpen, setPwOpen] = useState(false)
  const [resetDone, setResetDone] = useState(false)
  const [planSaved, setPlanSaved] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  // Do'kon xaridining natija xabari (muvaffaqiyat yoki sababi bilan).
  const [shopMsg, setShopMsg] = useState<{ ok: boolean; text: string } | null>(null)
  // Garov natija xabari — xarid kabi: rad etilsa SABAB ochiq ko'rsatiladi.
  const [betMsg, setBetMsg] = useState<{ ok: boolean; text: string } | null>(null)
  // Ochiq garov (bo'lsa) — sarlavhadagi satr shu ma'lumotdan olinadi.
  const bet = data.game.bet
  const isGuest = data.userId.startsWith('local-')
  const hasServerCopy = !isGuest && supabaseConfigured

  const deleteAll = async () => {
    setDeleting(true)
    setDeleteError(null)
    // Hisobga kirgan foydalanuvchida AVVAL serverdagi yozuvlar o'chiriladi:
    // aks holda keyingi kirishda progress serverdan qayta tiklanardi. Server
    // o'chirmasa, qurilmadagisi ham tegilmaydi — qayta urinish mumkin bo'lsin.
    if (hasServerCopy) {
      const res = await deleteRemoteData(data.userId)
      if (!res.ok) {
        setDeleting(false)
        setDeleteError(`${res.reasonUz ?? 'Server javob bermadi.'} Qurilmadagi ma’lumotlar özgarmadi.`)
        return
      }
    }
    try {
      await purgeUserData(data.userId)
      actions.resetAll()
      localStorage.removeItem(`aea-drafts:${data.userId}`)
      // Service Worker keshlaridagi Supabase javoblari ham tozalanadi
      // (logout'dagi kabi) — aks holda o'chirilgan ma'lumot cache'da qolardi.
      if (typeof caches !== 'undefined') {
        void caches
          .keys()
          .then((names) => Promise.all(names.filter((n) => n.startsWith('aea-')).map((n) => caches.delete(n))))
          .catch(() => undefined)
      }
      setResetDone(true)
    } catch (e) {
      // Oyna oçiq qoladi: xato sababi şu yerda körinadi va qayta uriniş mumkin.
      setDeleting(false)
      setDeleteError(safeErrorMessage(e))
      return
    }
    setDeleting(false)
    setConfirmReset(false)
  }

  useEffect(() => {
    let alive = true
    void Promise.all([loadQueue(data.userId), loadCacheMeta(data.userId)]).then(([q, c]) => {
      if (!alive) return
      setQueueLen(q.length)
      setCache(c)
    })
    return () => {
      alive = false
    }
  }, [data.userId, data.updatedAt])

  const examLeft = daysUntil(s.examDate)

  const levels = CEFR_LEVELS.map((l) => ({ id: l, label: l, disabled: !LOADED_LEVELS.includes(l) }))

  return (
    <div className="grid gap-4">
      <h1 className="title text-2xl">Sozlamalar</h1>
      <div className="grid md:grid-cols-2 gap-4 items-start">
        <div className="grid gap-4">
          <Card className="grid gap-4">
            <h2 className="text-lg">Öqiş</h2>
            <Segment label="Hozirgi daraja" options={levels} value={s.currentLevel} onPick={(l) => actions.setLevel(l)} />
            <Segment
              label="Maqsad daraja"
              options={(['A1', 'A2', 'B1', 'B2', 'C1'] as const).map((l) => ({ id: l, label: l, disabled: CEFR_LEVELS.indexOf(l) < CEFR_LEVELS.indexOf(s.currentLevel) }))}
              value={s.targetLevel}
              onPick={(l) => actions.setSettings({ targetLevel: l })}
            />
            <Segment
              label="Kunlik maqsad, XP"
              hint={`Bugun ${goal.value}/${goal.target} XP. Maqsadga yetsangiz ${GOAL_GEM_REWARD} gem beriladi.`}
              options={XP_GOAL_TIERS.map((t) => ({ id: t.xp, label: String(t.xp) }))}
              value={s.xpGoalXp}
              onPick={(xp) => actions.setSettings({ xpGoalXp: xp })}
            />
            <Segment
              label="Matn ölçami"
              options={[{ id: '100', label: 'Oddiy' }, { id: '112.5', label: 'Katta' }, { id: '125', label: 'Juda katta' }]}
              value={text}
              onPick={(v) => setPref('text', v)}
            />
          </Card>

          <Card className="grid gap-3">
            <h2 className="text-lg">Köriniş</h2>
            <Segment
              label="Rang"
              options={[{ id: 'light', label: 'Kunduzgi' }, { id: 'dark', label: 'Tungi' }, { id: 'system', label: 'Tizim' }] as const}
              value={s.theme}
              onPick={(theme) => actions.setSettings({ theme })}
            />
            <Toggle label="Animatsiyani kamaytiriş" note="Qahramonlar va ötişlar qimirlamaydi" checked={!s.motionEnabled} onChange={(v) => actions.setSettings({ motionEnabled: !v })} />
            <Toggle label="Yuqori kontrast" note="Matn va çegaralar töqroq" checked={contrast === '1'} onChange={(v) => setPref('contrast', v)} />
          </Card>
        </div>

        <div className="grid gap-4">
          <Card className="grid gap-3">
            <h2 className="text-lg">Öyin</h2>
            <Toggle
              label="Yuraklar"
              note={
                s.heartsEnabled
                  ? `Hozir ${hearts.count}/${hearts.max}${hearts.count < hearts.max && hearts.minutesLeft > 0 ? `, keyingisi ${hearts.minutesLeft} daqiqadan keyin` : ''}. Öçirilsa, xato darsni töxtatmaydi.`
                  : 'Öçiq: xato darsni töxtatmaydi.'
              }
              checked={s.heartsEnabled}
              onChange={(v) => actions.setSettings({ heartsEnabled: v })}
            />
            <Toggle
              label="Ligada qatnaşiş"
              note={isGuest ? 'Liga uçun hisob kerak' : 'Ismingiz va haftalik XP boşqa öquvçilarga körinadi'}
              checked={s.leagueOptIn && !isGuest}
              disabled={isGuest}
              onChange={(v) => actions.setSettings({ leagueOptIn: v })}
            />
            <details className="text-sm">
              <summary className="cursor-pointer min-h-11 flex items-center font-extrabold text-[var(--info-text)]">Yurak qanday qaytadi?</summary>
              <p className="muted">
                Xato javob uçun {HEARTS_COST_WRONG} yurak ketadi va {HEART_REFILL_MINUTES} daqiqada bittasi qaytadi. {HEART_PRACTICE_REVIEWS} ta
                sözni takrorlasangiz yoki ketma-ket {HEART_COMBO_STREAK} ta töğri javob bersangiz ham bittasi qaytadi. Mock
                imtihon, diagnostika va testlarda yurak ketmaydi.
              </p>
            </details>
          </Card>

          <Card className="grid gap-3">
            <h2 className="text-lg">Ovoz va matn</h2>
            <Toggle label="Tovuş" note="Töğri va xato javob belgisi" checked={sound === '1'} onChange={(v) => setPref('sound', v)} />
            <Toggle label="Ovozni sekin öqiş" note="Har yozuv sekin boşlanadi" checked={slow === '1'} onChange={(v) => setPref('slow', v)} />
            <Toggle label="Suhbat matnini doim körsatiş" note="Eşitişi qiyin öquvçilar uçun" checked={captions === '1'} onChange={(v) => setPref('captions', v)} />
            <Toggle label="Özbekça tarjimalarni yaşiriş" note="Söz ma’nosi inglizça izoh va misoldan. B1 dan tavsiya etiladi" checked={immersion} onChange={(v) => setPref('immersion', v)} />
            <Toggle
              label="Sun’iy intellekt tahlili"
              note={aiRuntimeEnabled(s.aiEnabled, netOnline) ? 'Yozuvingizni sun’iy intellekt ham tekşiradi' : 'Hozir ulanmagan: yozuvni qoidalar böyiça dastur tekşiradi'}
              checked={s.aiEnabled}
              onChange={(v) => actions.setSettings({ aiEnabled: v })}
            />
            <p className="text-xs muted">Ovoz, matn ölçami, kontrast va tarjima sozlamasi faqat şu qurilmada saqlanadi.</p>
          </Card>
        </div>
      </div>

      <Card className="grid gap-4">
        <h2 className="text-lg">Öquv rejasi</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={`Kunlik vaqt: ${s.dailyMinutes} daqiqa`}>
            <input
              type="range"
              min={30}
              max={240}
              step={5}
              value={s.dailyMinutes}
              onChange={(e) => actions.setSettings({ dailyMinutes: Number(e.target.value) })}
              className="scrub w-full h-11"
              style={{ '--at': `${((s.dailyMinutes - 30) / 210) * 100}%` } as CSSProperties}
            />
          </Field>
          <Field label="Imtihon sanasi" hint={examHint(examLeft)}>
            <input type="date" value={s.examDate ?? ''} onChange={(e) => actions.setSettings({ examDate: e.target.value || null })} className={inputCls} />
          </Field>
        </div>
        <div className="grid gap-2">
          <h3 className="text-sm">Bugungi taqsimot ({allocation.total} daqiqa)</h3>
          {SKILLS.map((k) => (
            <div key={k} className="flex items-center gap-2 text-sm">
              <span className="w-24 shrink-0">{skillLabelUz(k)}</span>
              <div className="bar flex-1">
                <span style={{ width: `${(allocation.minutes[k] / allocation.total) * 100}%` }} />
              </div>
              <span className="tabular-nums w-14 text-right">{allocation.minutes[k]} daq</span>
            </div>
          ))}
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold muted">Taqsimot qanday hisoblanadi?</summary>
            <ul className="mt-2 list-disc pl-5 muted">
              {allocation.reasonUz.map((r) => (
                <li key={r} className="text-sm">{r}</li>
              ))}
            </ul>
            <div className="mt-2 grid gap-1">
              {evidence.map((e) => (
                <div key={e.skill} className="flex items-center gap-2 text-xs">
                  <span className="w-24">{skillLabelUz(e.skill)}</span>
                  <span className="tabular-nums">{e.score} ball</span>
                  <Chip tone={e.score >= 72 ? 'ok' : e.score >= 50 ? 'warn' : 'bad'}>{e.evidenceCount} isbot</Chip>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] muted">{promotion.reasonUz}</p>
          </details>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            busy={syncing}
            onClick={async () => {
              setPlanSaved(false)
              if (!hasServerCopy) {
                setPlanSaved(true)
                return
              }
              setSyncing(true)
              const res = await actions.sync()
              setSyncing(false)
              setSyncMsg({ ok: res.ok, text: res.ok ? 'Öquv rejasi saqlandi va serverga yuborildi.' : (res.reasonUz ?? 'Yuborib bölmadi — navbat saqlandi.') })
              const q = await loadQueue(data.userId)
              setQueueLen(q.length)
            }}
          >
            Saqlaş
          </Button>
          {planSaved && <SuccessBanner>Öquv rejasi saqlandi.</SuccessBanner>}
        </div>
      </Card>

      <Card className="grid gap-4">
        <h2 className="text-lg flex items-center gap-2">
          Dökon <Ic name="gem" size={22} /> <span className="tabular-nums">{data.game.gems}</span>
        </h2>
        <div className="grid gap-1.5">
          <div className="grid sm:grid-cols-2 gap-2">
            {shop.map((it) => (
              <div key={it.id} className="rounded-xl border border-[var(--border)] p-3 grid gap-1.5">
                <div className="flex items-center gap-2">
                  <GameIcon name={it.id === 'freeze' ? 'shield' : it.id === 'xpBoost' ? 'bolt' : 'heart'} size={16} className="text-[var(--accent)]" />
                  <span className="text-sm font-semibold">{it.titleUz}</span>
                  <Chip tone={data.game.gems >= it.price ? 'ok' : 'warn'}>
                    <GameIcon name="gem" size={12} /> {it.price}
                  </Chip>
                </div>
                <p className="text-xs muted">{it.noteUz}</p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const res = actions.buy(it.id)
                    setShopMsg({ ok: res.ok, text: res.ok ? `${it.titleUz} olindi — ${it.price} gem sarflandi.` : (res.reasonUz ?? 'Xarid qilib bölmadi.') })
                  }}
                >
                  Sotib oliş
                </Button>
              </div>
            ))}
          </div>
          <p className="text-xs muted">
            Omborda eng köpi bilan {MAX_FREEZES} ta qalqon saqlanadi.
          </p>
          {shopMsg && (shopMsg.ok ? <SuccessBanner>{shopMsg.text}</SuccessBanner> : <InfoBanner tone="warn">{shopMsg.text}</InfoBanner>)}
        </div>

        <div className="grid gap-1.5">
          <span className="text-sm font-semibold">Garov — «Double or Nothing»</span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                const res = actions.placeStreakBet()
                setBetMsg({
                  ok: res.ok,
                  text: res.ok ? `Garov tikildi — ${BET_COST_GEMS} gem sarflandi.` : (res.reasonUz ?? 'Garov tikib bölmadi.'),
                })
              }}
            >
              Garov: {BET_COST_GEMS} gem tikib, zanjirni {BET_STREAK_DAYS} kunga uzaytirsak {BET_WIN_GEMS} gem qaytadi
            </Button>
            {bet && (
              <Chip tone="brand">
                Garov oçiq: {bet.startDay} kunidan {bet.gems} gem tikilgan
              </Chip>
            )}
          </div>
          <p className="text-xs muted">
            Garov oçilgan kundan {BET_DAYS} kun ötsa va zanjir kamida {BET_STREAK_DAYS} kunga ösgan bölsa{' '}
            {BET_WIN_GEMS} gem qaytadi; aks holda tikilgan gem yöqoladi. Qalqonlar zanjirni uzmaydi — ular ham
            garov hisobiga kiradi.
          </p>
          {betMsg && (betMsg.ok ? <SuccessBanner>{betMsg.text}</SuccessBanner> : <InfoBanner tone="warn">{betMsg.text}</InfoBanner>)}
        </div>
      </Card>

      <Card className="grid gap-3">
        <h2 className="text-lg">Hisob va ma’lumotlar</h2>
        <p className="text-sm muted">
          {isGuest
            ? 'Siz mehmonsiz: natijalar faqat şu qurilmada. Hisob oçsangiz, ular boşqa qurilmada ham körinadi.'
            : 'Natijalaringiz hisobingizda saqlanadi, ularni faqat siz körasiz.'}
        </p>
        <ul className="grid gap-1 text-sm">
          <li>
            {hasServerCopy
              ? queueLen
                ? `${queueLen} ta yozuv yuboriliş navbatida. Internet bölsa özi yuboriladi.`
                : queueLen === 0 && 'Barça natija yuborilgan.'
              : null}
          </li>
          <li>
            {cache
              ? `Internetsiz tayyor: ${cache.level} darajasi, ${cache.dayIds.length} kun va ${cache.vocabIds.length} söz.`
              : 'Internetsiz öqiş uçun hali heç narsa saqlanmagan.'}
          </li>
        </ul>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            busy={syncing}
            onClick={async () => {
              setSyncing(true)
              const res = await actions.sync()
              setSyncing(false)
              setSyncMsg({
                ok: res.ok,
                text: res.ok
                  ? `${res.done > 0 ? `${res.done} ta yozuv yuborildi.` : 'Yuboriladigan yangi özgariş yöq.'}${
                      res.pulled ? ' Serverdagi ma’lumotlar qurilmadagisi bilan birlaştirildi.' : ''
                    }`
                  : (res.reasonUz ?? 'Yuborib bölmadi — navbat saqlandi.'),
              })
              const q = await loadQueue(data.userId)
              setQueueLen(q.length)
            }}
          >
            Hoziroq sinxronizatsiya qiliş
          </Button>
          <SignOutButton />
        </div>
        {syncMsg && (syncMsg.ok ? <SuccessBanner>{syncMsg.text}</SuccessBanner> : <InfoBanner tone="warn">{syncMsg.text}</InfoBanner>)}
      </Card>

      {/* --- Xavf zonasi --- */}
      <Card className="grid gap-3 border-l-4 !border-l-[var(--bad)]">
        <h2 className="font-bold text-[var(--bad)]">Ma’lumotlarni öçiriş</h2>
        <p className="text-sm muted">
          Barça natija şu qurilmadan{hasServerCopy ? ' va hisobingizdan' : ''} öçiriladi. Uni qaytarib bölmaydi.
        </p>
        <div className="flex flex-wrap gap-2">
          {hasServerCopy && (
            <>
              <Button variant="secondary" onClick={() => setPwOpen(true)}>
                Parolni özgartiriş
              </Button>
              <Link to="/support">
                <Button variant="secondary">Adminga murojaat</Button>
              </Link>
            </>
          )}
          <Button variant="danger" disabled={syncing} onClick={() => setConfirmReset(true)}>
            Barça ma’lumotni öçiriş
          </Button>
        </div>
        <ChangePasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
        {resetDone && <SuccessBanner>Ma’lumotlar öçirildi — ilova boşlanğiç holatga qaytdi.</SuccessBanner>}
      </Card>

      <Modal
        open={confirmReset}
        title="Ma’lumotlarni öçirasizmi?"
        onClose={() => {
          if (deleting) return
          setDeleteError(null)
          setConfirmReset(false)
        }}
      >
        <div className="grid gap-3">
          <p className="text-sm">
            Bu amal {data.attempts.length} ta uriniş, {Object.keys(data.srs).filter(isWordSrs).length} ta söz holati,
            {' '}{data.writing.length} ta yoziş va {data.speaking.length} ta gapiriş seansini öçiradi.
          </p>
          <InfoBanner tone="warn">
            {hasServerCopy
              ? 'Serverdagi barça şaxsiy yozuvlaringiz ham öçiriladi (hisobning özi qoladi), söng şu qurilmadagi natijalar öçiriladi.'
              : 'Ma’lumotlar faqat şu qurilmada saqlangan — ular butunlay öçiriladi.'}
          </InfoBanner>
          {deleteError && <InfoBanner tone="warn">{deleteError}</InfoBanner>}
          <div className="flex gap-2 justify-end">
            <Button
              variant="ghost"
              disabled={deleting}
              onClick={() => {
                setDeleteError(null)
                setConfirmReset(false)
              }}
            >
              Bekor qiliş
            </Button>
            <Button variant="danger" busy={deleting} onClick={() => void deleteAll()}>
              Ha, öçirilsin
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
