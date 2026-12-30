/** Haftalik liga. Qatnaşiş ixtiyoriy: yoqilmaguniça ism boşqalarga yuborilmaydi. */
import { Link } from 'react-router-dom'
import { Hero } from '../components/Art'
import { uiArt } from '../lib/art'
import { CHUNKY, CHUNKY_GO } from '../components/chunky'
import { LEAGUES, leagueById } from '../lib/gameConfig'
import { useStore } from '../lib/storeContext'

export default function League() {
  const { data, league, actions } = useStore()
  const cur = leagueById(league.leagueId)
  const at = LEAGUES.findIndex((l) => l.id === cur.id)
  const on = data.settings.leagueOptIn
  const guest = data.userId.startsWith('local-')
  const board = data.game.league?.weekStart === league.weekStart ? data.game.league.entries.filter((e) => e.userId === data.userId || e.name) : []
  const from = Math.max(0, Math.min(at - 1, LEAGUES.length - 4))
  return (
    <div className="grid gap-4 max-w-2xl w-full mx-auto">
      <div className="flex items-center justify-center gap-4" aria-hidden>
        {LEAGUES.slice(from, from + 4).map((l) => (
          <img key={l.id} src={uiArt(`league-${l.id}.webp`)} alt="" className={l.id === cur.id ? 'h-24' : `h-14 ${LEAGUES.indexOf(l) > at ? 'grayscale opacity-40' : ''}`} />
        ))}
      </div>
      <div className="text-center grid gap-1">
        <h1 className="title text-2xl">{cur.titleUz} ligasi</h1>
        <p className="muted font-bold">
          Bu hafta <b className="text-[var(--text)] tabular-nums">{league.xp} XP</b> töpladingiz.
          {on && cur.promoteTop > 0 ? ` Birinçi ${cur.promoteTop} kişi keyingi ligaga ötadi.` : ''}
        </p>
      </div>
      {!on ? (
        <section className="panel p-5 grid gap-3 justify-items-center text-center">
          <Hero name="lola" className="h-32" />
          <h2 className="text-lg font-extrabold">Liga hozir öçiq emas</h2>
          <p className="muted font-semibold max-w-md">
            Ligada bir hafta davomida kim köproq maşq qilgani körinadi. Yoqsangiz, ismingiz va haftalik XP şu ligadagi boşqa öquvçilarga körinadi. Istalgan payt Sozlamalardan öçirasiz.
          </p>
          {guest ? (
            <p className="font-bold">Liga uçun hisob kerak: röyxatdan ötganlar qatnaşadi.</p>
          ) : (
            <button type="button" className={`${CHUNKY} ${CHUNKY_GO} px-6 py-3`} onClick={() => actions.setSettings({ leagueOptIn: true })}>
              Ligada qatnaşiş
            </button>
          )}
        </section>
      ) : board.length === 0 ? (
        <section className="panel p-5 text-center grid gap-2">
          <h2 className="font-extrabold">Jadval hali kelmadi</h2>
          <p className="muted font-semibold">Internet bor paytda natija yuborilgaç, ligadoşlaringiz şu yerda çiqadi.</p>
        </section>
      ) : (
        <ol className="grid gap-2">
          {board.map((e, i) => {
            const me = e.userId === data.userId
            return (
              <li key={e.userId} className={`row font-extrabold ${me ? '!bg-[var(--good)] !border-[var(--good-line)] text-[var(--good-text)]' : ''}`}>
                <span className="w-7 text-center tabular-nums">{i + 1}</span>
                <span className="flex-1 min-w-0 truncate">{me ? 'Siz' : e.name}</span>
                <span className="tabular-nums">{e.xp} XP</span>
              </li>
            )
          })}
        </ol>
      )}
      <p className="text-center text-sm">
        <Link to="/practice" className="font-extrabold text-[var(--info-text)] underline">
          Maşq qilib XP yiğiş
        </Link>
      </p>
    </div>
  )
}
