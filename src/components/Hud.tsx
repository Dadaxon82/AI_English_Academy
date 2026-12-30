/** Daraja, ketma-ket kun, gem va yurak — barça asosiy sahifalarda bir xil qator. */
import { Link } from 'react-router-dom'
import { pathLevel } from '../lib/sections'
import { useStore } from '../lib/storeContext'
import { Ic } from './Art'

export default function Hud({ className = '' }: { className?: string }) {
  const { data, streak, hearts } = useStore()
  const level = pathLevel(data)
  return (
    <div className={`flex items-center justify-between gap-2 ${className}`}>
      <Link to="/sections" className="pill text-[var(--info-text)]" aria-label={`Daraja ${level}: bölimlarni oçiş`}>
        {level}
      </Link>
      <Link to="/today" className="pill" aria-label={`${streak} kun ketma-ket: bugungi reja`}>
        <Ic name="fire" /> {streak}
      </Link>
      <Link to="/settings" className="pill" aria-label={`${data.game.gems} gem: dökon`}>
        <Ic name="gem" /> {data.game.gems}
      </Link>
      <Link to="/practice" className="pill" aria-label={hearts.enabled ? `${hearts.count} ta yurak: maşq` : 'Yuraklar öçirilgan: maşq'}>
        <Ic name="heart" /> {hearts.enabled ? hearts.count : '∞'}
      </Link>
    </div>
  )
}
