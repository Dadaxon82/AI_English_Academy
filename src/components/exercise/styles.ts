/** Mashq ekrani klasslari (variant kartasi, so'z plitkasi). Ranglar — `index.css` dagi `.opt-*`. */
import { CHUNKY } from '../chunky'

/** Katta "3D" tugma (pastki chegara — chuqurlik). */
export const chunkyBtn = `min-w-32 sm:min-w-40 ${CHUNKY} px-4 sm:px-6 py-3`

/** Variant kartasi (raqamli belgi bilan). */
export const cardCls = 'aea-choice opt w-full min-h-12 flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-base text-left disabled:cursor-default'
export const cardOn = 'opt-on'
/** Variant rangi: tekşirilgandan keyin töğrisi yaşil, tanlangan xatosi töq sariq. */
export const optTone = (on: boolean, right: boolean, locked: boolean) => (locked && right ? 'opt-good' : locked && on ? 'opt-fix' : on ? cardOn : '')
/** Juftlangan karta — hali tekshirilmagan. */
export const cardPaired = 'opt-paired'

/** So'z plitkasi. */
export const tileCls = 'aea-choice opt inline-flex items-center min-h-11 rounded-xl px-3.5 py-1.5 text-base disabled:cursor-default'
