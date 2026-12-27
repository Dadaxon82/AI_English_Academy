/**
 * Harfni barmoq yoki sichqoncha bilan yozib ko'rish. Yozuv tekshirilmaydi, ball
 * bermaydi va saqlanmaydi: baholanadigan qism — pastdagi variantlardan tanlash.
 */
import { useRef, type PointerEvent } from 'react'
import { Button } from '../ui'

export default function LetterCanvas({ letter }: { letter: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const last = useRef<{ x: number; y: number } | null>(null)

  const point = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - box.left) * e.currentTarget.width) / box.width, y: ((e.clientY - box.top) * e.currentTarget.height) / box.height }
  }
  const draw = (e: PointerEvent<HTMLCanvasElement>) => {
    const from = last.current
    const ctx = e.currentTarget.getContext('2d')
    if (!from || !ctx) return
    const to = point(e)
    ctx.strokeStyle = getComputedStyle(e.currentTarget).color
    ctx.lineWidth = 14
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
    last.current = to
  }
  const clear = () => {
    const c = ref.current
    c?.getContext('2d')?.clearRect(0, 0, c.width, c.height)
  }

  return (
    <div className="grid gap-2 justify-items-center">
      <div className="relative w-full max-w-56 aspect-square rounded-2xl border-2 bg-[var(--panel-2)]">
        <span aria-hidden lang="en" className="absolute inset-0 grid place-items-center text-[9rem] leading-none font-semibold opacity-15 select-none">
          {letter}
        </span>
        <canvas
          ref={ref}
          width={448}
          height={448}
          aria-hidden
          className="absolute inset-0 size-full touch-none text-navy-700 dark:text-navy-300"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            last.current = point(e)
            draw(e)
          }}
          onPointerMove={draw}
          onPointerUp={() => (last.current = null)}
          onPointerCancel={() => (last.current = null)}
        />
      </div>
      <Button variant="ghost" size="sm" onClick={clear}>
        Yozuvni tozalaş
      </Button>
      <p className="text-xs muted text-center">Xohlasangiz, kulrang harf ustidan yozib köring. Yozuv tekşirilmaydi va saqlanmaydi. Söng quyidan kiçik harfni tanlang.</p>
    </div>
  )
}
