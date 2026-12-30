/** Profil: statistika, yutuqlar va hisobga oid sahifalar. */
import { Link } from 'react-router-dom'
import { Hero, Ic } from '../components/Art'
import { type IcName } from '../lib/art'
import LanguageFlags from '../components/LanguageFlags'
import { Bar } from '../components/Rail'
import SignOutButton from '../components/SignOutButton'
import { useIsAdmin } from '../lib/admin'
import { useAuthActions } from '../lib/authContext'
import { startApkDownload } from '../lib/apk'
import { leagueById } from '../lib/gameConfig'
import { useStore } from '../lib/storeContext'

const LINKS: { to: string; label: string; note: string; ic: IcName; onClick?: () => void }[] = [
  { to: '/today', label: 'Bugun', note: 'Kunlik reja va vaqt', ic: 'fire' },
  { to: '/progress', label: 'Progress', note: 'Könikmalar, dalillar, sertifikat', ic: 'cup' },
  { to: '/sections', label: 'Bölimlar', note: 'A0 dan C1 gaça, sakraş testi', ic: 'pin' },
  { to: '/path', label: 'Kunlar röyxati va 3D olam', note: 'Har kunning barça bölimlari', ic: 'book' },
  { to: '/settings', label: 'Sozlamalar', note: 'Köriniş, maqsad, yuraklar, hisob', ic: 'dumb' },
  { to: '/mobile-app', label: 'Mobil ilova', note: 'Android uçun APK', ic: 'star', onClick: startApkDownload },
]

export default function Profile() {
  const { data, streak, learnedCount, achievements, league } = useStore()
  const auth = useAuthActions()
  const isAdmin = useIsAdmin(auth?.userId ?? null) === 'admin'
  const guest = data.userId.startsWith('local-')
  const stats: { ic: IcName; value: string | number; label: string }[] = [
    { ic: 'fire', value: streak, label: 'ketma-ket kun' },
    { ic: 'star', value: data.xp, label: 'jami XP' },
    { ic: 'shield', value: leagueById(league.leagueId).titleUz, label: 'liga' },
    { ic: 'abc', value: learnedCount, label: 'örganilgan söz' },
  ]
  const links = [
    ...LINKS,
    ...(guest ? [] : [{ to: '/support', label: 'Yordam', note: 'Adminga murojaat', ic: 'chat' as IcName }]),
    ...(isAdmin ? [{ to: '/admin', label: 'Admin panel', note: 'Foydalanuvçilar va murojaatlar', ic: 'shield' as IcName }] : []),
  ]
  return (
    <div className="grid gap-4">
      <div className="relative overflow-hidden rounded-3xl h-40 sm:h-48" style={{ background: 'linear-gradient(#17a894,#0b7a68)' }}>
        <Hero name="boy" mood="happy" className="absolute left-1/2 -translate-x-1/2 top-3 h-72" />
      </div>
      <div>
        <h1 className="text-2xl font-black">{data.profileName || (guest ? 'Mehmon' : 'Öquvçi')}</h1>
        <p className="muted font-bold">
          {data.settings.currentLevel} daraja · maqsad {data.settings.targetLevel}
        </p>
      </div>
      <h2 className="title text-lg">Statistika</h2>
      <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map((s) => (
          <li key={s.label} className="panel p-3 flex items-center gap-3">
            <Ic name={s.ic} size={30} />
            <span className="min-w-0">
              <b className="block text-lg leading-tight tabular-nums truncate">{s.value}</b>
              <span className="muted text-xs font-bold">{s.label}</span>
            </span>
          </li>
        ))}
      </ul>
      <h2 className="title text-lg">Yutuqlar</h2>
      <ul className="grid sm:grid-cols-2 gap-3">
        {achievements.map((a) => (
          <li key={a.spec.id} className="panel p-3 flex items-center gap-3">
            <Ic name={a.level > 0 ? 'cup' : 'shield'} size={34} className={a.level > 0 ? '' : 'grayscale opacity-60'} />
            <span className="flex-1 min-w-0 grid gap-1">
              <b>{a.spec.titleUz}</b>
              <span className="muted text-xs font-bold tabular-nums">
                {a.nextTarget === null ? `${a.value} · eng yuqori daraja` : `${a.value} / ${a.nextTarget}`}
              </span>
              <Bar ratio={a.ratio} label={a.spec.titleUz} />
            </span>
          </li>
        ))}
      </ul>
      <h2 className="title text-lg">Sahifalar</h2>
      <ul className="grid sm:grid-cols-2 gap-3">
        {links.map((l) => (
          <li key={l.to}>
            <Link to={l.to} onClick={'onClick' in l ? l.onClick : undefined} className="row hover:bg-[var(--panel-2)]">
              <Ic name={l.ic} size={28} />
              <span className="flex-1">
                <b className="block">{l.label}</b>
                <span className="muted text-xs font-bold">{l.note}</span>
              </span>
              <span aria-hidden className="muted font-black">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LanguageFlags />
        <SignOutButton />
      </div>
    </div>
  )
}
