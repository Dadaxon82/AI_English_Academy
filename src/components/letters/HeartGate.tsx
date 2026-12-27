/** Yuraklar tugaganda: bepul tiklanish mashqi. Darslik va audio ochiq qoladi. */
import { useStore } from '../../lib/storeContext'
import { chunkyGreen } from '../chunky'
import { GameIcon } from '../icons'

export default function HeartGate({ questions, onStart }: { questions: number; onStart: () => void }) {
  const { hearts } = useStore()
  return (
    <div className="grid gap-4 justify-items-start">
      <h2 className="flex items-center gap-2 text-xl sm:text-2xl font-extrabold leading-tight">
        <GameIcon name="heart" size={24} filled={false} className="text-[var(--heart)]" />
        Yuraklar tugadi
      </h2>
      <p>
        {questions} ta oson savoldan iborat bepul maşqni bajaring: oxirida 1 ta yurak qaytadi. Bu maşqda xato uçun yurak kamaymaydi.
      </p>
      <button type="button" className={chunkyGreen} onClick={onStart}>
        Tiklaniş maşqini boşlaş
      </button>
      <p className="text-sm muted">
        {hearts.minutesLeft > 0 && `Kutsangiz, ${hearts.minutesLeft} daqiqadan keyin ham bitta yurak qaytadi. `}
        Darslik va audiolar hozir ham oçiq.
      </p>
    </div>
  )
}
