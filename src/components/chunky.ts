/**
 * Yaltiroq «3D» tugmalar — bitta manba (dars, mashq, bo'limlar, o'yinlar).
 * Rang va soya `index.css` dagi `.btn3d` + `.btn-*` klasslarida, 1.7.0 Android uslubi bilan bir xil.
 *
 * O'lcham chaqiruvchida (px/py, w-full, min-w) — shakl va holatlar shu yerda.
 */
export const CHUNKY =
  'btn3d inline-flex items-center justify-center min-h-12 text-center text-sm font-extrabold uppercase tracking-wide disabled:cursor-not-allowed'

export const CHUNKY_GO = 'btn-blue'
/** To'g'ri javobdan keyingi «Davom etiş». */
export const CHUNKY_OK = 'btn-green'
/** Xato izohidan keyingi «Tuşundim». */
export const CHUNKY_NO = 'btn-amber'
export const CHUNKY_ALT = 'btn-amber'
export const CHUNKY_PLAIN = 'btn-plain'
export const CHUNKY_OFF = 'btn-off'

/** Tayyor kombinatsiyalar (dars pleyeri o'lchami). */
export const chunkyGreen = `${CHUNKY} px-6 py-3 disabled:opacity-60 ${CHUNKY_GO}`
export const chunkyPlain = `${CHUNKY} px-6 py-3 disabled:opacity-60 ${CHUNKY_PLAIN}`
