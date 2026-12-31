/** «Maşq»: bugungi takror va barça maşq turlari bitta joyda. */
import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { Hero, Ic } from '../components/Art'
import { type IcName } from '../lib/art'
import { CHUNKY, CHUNKY_ALT } from '../components/chunky'
import { findExercise } from '../content'
import { useAuthActions } from '../lib/authContext'
import { isGuestAllowedPath } from '../lib/guest'
import { nextLetterLesson } from '../lib/letterLesson'
import { unresolvedMistakes } from '../lib/mistakes'
import { useStore } from '../lib/storeContext'

interface Tool {
  to: string
  label: string
  note: string
  ic: IcName
}
const SKILLS: Tool[] = [
  { to: '/listening', label: 'Tinglaş', note: 'Suhbat va savollar', ic: 'ear' },
  { to: '/speaking', label: 'Gapiriş', note: 'Ovoz çiqarib aytiş', ic: 'chat' },
  { to: '/reading', label: 'Öqiş', note: 'Matn va savollar', ic: 'book' },
  { to: '/writing', label: 'Yoziş', note: 'Xat, hikoya, esse', ic: 'fix' },
  { to: '/grammar', label: 'Grammatika', note: 'Qoida va maşqlar', ic: 'star' },
  { to: '/pronunciation', label: 'Talaffuz', note: 'Tovuşlarni ajratiş', ic: 'ear' },
]
const TALK: Tool[] = [
  { to: '/alphabet', label: 'Alifbo', note: 'Harf nomi va tovuşi', ic: 'abc' },
  { to: '/dialogues', label: 'Suhbatlar', note: 'Kafe, dökon, köça', ic: 'chat' },
  { to: '/conversation', label: 'Suhbatdoş', note: 'Yozişib gaplaşiş', ic: 'chat' },
  { to: '/shorts', label: 'Video şortlar', note: 'Qisqa sahna va savol', ic: 'star' },
  { to: '/quick', label: '5 daqiqa', note: 'Vaqt kam bölganda', ic: 'fire' },
  { to: '/community', label: 'Hamjamiyat', note: 'Yozma işga fikr', ic: 'user' },
  { to: '/mock-exam', label: 'Mock Exam', note: 'Töliq imtihon', ic: 'cup' },
  { to: '/errors', label: 'Xatolar daftari', note: 'Qayta işlaş', ic: 'fix' },
]

export default function Practice() {
  const { data, dueCount } = useStore()
  const guest = Boolean(useAuthActions()?.guest)
  const mistakes = useMemo(() => unresolvedMistakes(data.attempts, findExercise).length, [data.attempts])
  const waiting = [dueCount > 0 && `${dueCount} ta söz`, mistakes > 0 && `${mistakes} ta xato`].filter(Boolean).join(' · ')
  const grid = (tools: Tool[]) => (
    <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {tools.map((t) => {
        const locked = guest && !isGuestAllowedPath(t.to)
        return (
          <li key={t.to}>
            <Link to={t.to} className="panel h-full p-3 grid gap-1 justify-items-center content-start text-center hover:bg-[var(--panel-2)]">
              <Ic name={t.ic} size={40} />
              <span className="font-extrabold">{t.label}</span>
              <span className="muted text-xs font-semibold">{locked ? 'Röyxatdan ötganlar uçun' : t.note}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
  return (
    <div className="grid gap-4">
      <h1 className="title text-2xl">Maşq</h1>
      <section className="relative overflow-hidden rounded-3xl p-5 pr-28 text-white border-b-4 border-[#123f92]" style={{ background: 'linear-gradient(135deg,#226ce4,#1650b4)' }}>
        <h2 className="text-xl font-black">Bugungi takror</h2>
        <p className="font-bold text-sm mb-3">{waiting || 'Hozirça takrorlaydigan narsa yöq. Yöldagi keyingi darsni oçing.'}</p>
        <Link to={dueCount > 0 ? '/vocabulary' : mistakes > 0 ? '/errors' : '/dashboard'} className={`${CHUNKY} ${CHUNKY_ALT} px-6 py-2.5`}>
          {waiting ? 'Boşlaş' : 'Yölga ötiş'}
        </Link>
        <Hero name="qoplon" className="absolute right-3 bottom-0 h-28" />
      </section>
      <h2 className="title text-lg">Könikma böyiça</h2>
      {grid(SKILLS)}
      <h2 className="title text-lg">Özim tanlayman</h2>
      {grid(TALK.map((t) => (t.to === '/alphabet' ? { ...t, to: `/alphabet/${nextLetterLesson(data.path.passedTests).id}` } : t)))}
    </div>
  )
}
