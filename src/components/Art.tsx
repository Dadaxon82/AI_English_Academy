/** Rangli belgilar (`public/ui`) va qahramonlar (`public/heroes`). */
import { heroFile, uiArt, type HeroMood, type HeroName, type IcName } from '../lib/art'

export function Ic({ name, size = 24, className = '' }: { name: IcName; size?: number; className?: string }) {
  return <img src={uiArt(`ic-${name}.svg`)} alt="" width={size} height={size} className={`shrink-0 ${className}`} />
}

export function Hero({ name, mood = 'neutral', className = '', alt = '' }: { name: HeroName; mood?: HeroMood; className?: string; alt?: string }) {
  return <img src={heroFile(name, mood)} alt={alt} className={`object-contain select-none ${className}`} />
}
