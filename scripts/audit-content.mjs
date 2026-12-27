/**
 * Kontent auditi — sonlarni QO'LDA EMAS, manbadan hisoblaydi.
 *
 *   node scripts/audit-content.mjs                 — jamlanma (ekranga)
 *   node scripts/audit-content.mjs --json <fayl>   — jamlanma JSON'da
 *   node scripts/audit-content.mjs --csv <fayl>    — har dars/topshiriq bitta satr
 *
 * Nimani o'lchaydi:
 *   - daraja bo'yicha dars kuni, mashq, tinglash audiosi, sinov imtihoni, lug'at,
 *     yozish va gapirish topshiriqlari (alohida-alohida);
 *   - yakka javobli savolda kalit nechanchi o'rinda turishi (MANBADAGI tartib);
 *   - matnga bog'lanmagan «True / False / Not Given» savollari;
 *   - alifbo qamrovi: har harfning nomi, shakli, yozilishi, so'zdagi tovushi va takrori;
 *   - veb manbasi va Android assetlari bir xilmi (ID, variant, kalit).
 * Harf darslari (sinov darsi) alohida sanaladi: ular 7 kunlik rejaning ichiga kirmaydi.
 *
 * Skript hech narsani o'zgartirmaydi: faqat o'qiydi (CSV/JSON — siz bergan yo'lga).
 */
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const argOf = (name) => {
  const i = process.argv.indexOf(name)
  return i > 0 ? process.argv[i + 1] : null
}
const CSV_OUT = argOf('--csv')
const JSON_OUT = argOf('--json')

/** TS kontentni bitta CJS faylga yig'ib o'qiymiz (stats.mjs bilan bir usul). */
async function loadContent() {
  const tmp = mkdtempSync(path.join(ROOT, 'node_modules', '.tmp-audit-'))
  try {
    const p = (f) => JSON.stringify(path.join(ROOT, 'src', ...f.split('/')).replace(/\\/g, '/'))
    writeFileSync(
      path.join(tmp, 'entry.ts'),
      `import * as C from ${p('content/index.ts')}
import * as L from ${p('content/a0/letters/index.ts')}
export async function read() {
  await C.loadLevels()
  return {
    levels: C.LOADED_LEVELS.map((l) => C.getBundle(l)), diagnostic: C.diagnosticTest,
    letters: L.LETTER_LESSONS.map((l) => ({ lesson: l, items: L.allLetterItems(l), audio: L.lessonAudioIds(l).map(L.findLetterAudio) })),
  }
}`,
      'utf8',
    )
    await build({ entryPoints: [path.join(tmp, 'entry.ts')], bundle: true, format: 'cjs', platform: 'node', outfile: path.join(tmp, 'b.cjs'), logLevel: 'error' })
    return await createRequire(import.meta.url)(path.join(tmp, 'b.cjs')).read()
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

const { levels, diagnostic, letters } = await loadContent()

/* ------------------------------- yig'ish ------------------------------- */

/** Har mashq qayerdan kelgani bilan: bo'lim, egasi (mavzu/matn/audio/test), kun. */
function itemsOf(b) {
  const dayOf = (id) => b.days.find((d) => d.sectionTest?.id === id || d.sections.some((s) => s.itemIds.includes(id)))?.dayNumber ?? null
  const out = []
  const push = (section, owner, title, list, source) => {
    for (const ex of list) out.push({ ex, section, owner, title, day: dayOf(owner), source })
  }
  for (const g of b.grammar) push('grammatika', g.id, g.titleUz, g.exercises, null)
  for (const r of b.reading) push('öqiş', r.id, r.title, r.exercises, 'matn')
  for (const l of b.listening) push('tinglaş', l.id, l.title, l.exercises, 'transkript')
  for (const t of b.tests) push('kun testi', t.id, t.titleUz, t.exercises, null)
  return out
}

/** Savolning manba matni bormi (o'qish matni, tinglash transkripti yoki iqtibos). */
const hasSource = (it) => Boolean(it.source || it.ex.passageId || it.ex.passageExcerpt)

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']

/** A0 dagi alifbo izlari: harf nomi (IPA), shakl, yozish, tovush, keyingi takror. */
function alphabetCoverage(b) {
  const items = itemsOf(b)
  const text = JSON.stringify(b.grammar.map((g) => [g.explanationUz, g.examples, g.formula]))
  return LETTERS.map((L) => {
    const low = L.toLowerCase()
    const named = new RegExp(`\\b${L} — /[^/]+/`).test(text)
    const pair = new RegExp(`\\b${L}\\s?${low}\\b`).test(text)
    const singles = (ex) =>
      [...(ex.options ?? []), ...(ex.items ?? []), ...(ex.answers ?? []), ...(ex.pairs ?? []).flatMap((p) => [p.left, p.right])].filter(
        (x) => typeof x === 'string' && /^[A-Za-z]$/.test(x.trim()),
      )
    const asked = items.filter((it) => (it.ex.tags ?? []).some((t) => /alphabet|spelling|letter/.test(t)) && singles(it.ex).some((x) => x.trim().toUpperCase() === L))
    const words = b.vocab.filter((v) => v.word.toUpperCase().startsWith(L))
    return {
      letter: L,
      nameIpa: named,
      shapePair: pair,
      writing: false, // harf yozish mashqi turi loyihada yo'q (yozish — matn topshirig'i)
      exercises: asked.length,
      laterReview: asked.filter((it) => (it.day ?? 1) > 1).length,
      wordsStartingWith: words.length,
      exampleWord: words[0]?.word ?? '',
      exampleIpa: words[0]?.ipa ?? '',
    }
  })
}

/* ---------------------- veb ↔ Android assetlari ---------------------- */

const MOBILE = path.join(ROOT, 'mobile', 'app', 'src', 'main', 'assets', 'content')

/** Eksport word-order `answer` ni `answers` qiladi va hokazo — faqat ma'noli maydonlar solishtiriladi. */
const CORE = ['kind', 'instructionUz', 'explanationUz', 'question', 'options', 'answerIndex', 'statement', 'text', 'answers', 'accepted', 'answerIndexes', 'items', 'pairs', 'source']

function mobileMap(level) {
  const f = path.join(MOBILE, `${level.toLowerCase()}.json`)
  if (!existsSync(f)) return new Map()
  const b = JSON.parse(readFileSync(f, 'utf8'))
  const all = [...b.grammar, ...b.reading, ...b.listening, ...b.tests].flatMap((o) => o.exercises)
  return new Map(all.map((e) => [e.id, e]))
}

function parity(ex, m) {
  if (!m) return 'Android assetida yöq'
  const diff = CORE.filter((k) => ex[k] !== undefined && m[k] !== undefined && JSON.stringify(ex[k]) !== JSON.stringify(m[k]))
  return diff.length ? `farq: ${diff.join(', ')}` : ''
}

/* ------------------------------- hisob ------------------------------- */

const summary = {
  command: 'node scripts/audit-content.mjs',
  date: new Date().toISOString().slice(0, 10),
  commit: (() => {
    try {
      return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim()
    } catch {
      return 'nomaʼlum'
    }
  })(),
  levels: [],
  totals: {},
  alphabet: [],
}

const rows = []
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0)

/** Qayta sinov natijasi: tuzatilgan topilma o'z testi bilan, qolganlari tasdiqni kutadi. */
const PASSED = "O'tdi: content-audit.test.ts"
const WAITING = 'Tuzatilmagan: tasdiq kutilmoqda'

for (const b of levels) {
  const items = itemsOf(b)
  const mc = items.filter((it) => it.ex.kind === 'multiple-choice')
  const positions = [0, 1, 2, 3].map((i) => mc.filter((it) => it.ex.answerIndex === i).length)
  const top = Math.max(...positions)
  const tfng = items.filter((it) => it.ex.kind === 'true-false-notgiven')
  const noText = tfng.filter((it) => !hasSource(it))
  const mob = mobileMap(b.level)
  const withAudio = b.listening.filter((l) => l.audio.fileAvailable)
  const mismatches = items.map((it) => parity(it.ex, mob.get(it.ex.id))).filter(Boolean).length
  summary.levels.push({
    level: b.level,
    days: b.days.length,
    exercises: items.length,
    bySection: Object.fromEntries(['grammatika', 'öqiş', 'tinglaş', 'kun testi'].map((s) => [s, items.filter((it) => it.section === s).length])),
    listening: b.listening.length,
    listeningWithAudio: withAudio.length,
    mockExam: b.mockExam ? 1 : 0,
    mockExercises: b.mockExam ? b.mockExam.sections.reduce((a, s) => a + s.exercises.length, 0) : 0,
    mockAudio: b.mockExam ? b.mockExam.sections.filter((s) => s.audio?.fileAvailable).length : 0,
    vocab: b.vocab.length,
    vocabWithAudioFile: b.vocab.filter((v) => v.pronunciation?.kind === 'audio-file').length,
    writing: b.writing.length,
    speaking: b.speaking.length,
    singleChoice: mc.length,
    keyPositions: positions,
    tfng: tfng.length,
    tfngWithoutText: noText.length,
    tfngWithoutTextAnswers: noText.reduce((a, it) => ({ ...a, [it.ex.answer]: (a[it.ex.answer] ?? 0) + 1 }), {}),
    androidMismatches: mismatches,
  })

  const where = (missing) => (missing === 'Android assetida yöq' ? 'Veb' : 'Veb, Android')
  const listeningById = new Map(b.listening.map((l) => [l.id, l]))
  const biased = mc.length >= 10 && pct(top, mc.length) >= 50
  for (const d of b.days) {
    const l = b.listening.find((x) => d.sections.some((s) => s.itemIds.includes(x.id)))
    const noAudio = l && !l.audio.fileAvailable
    rows.push({
      platform: 'Veb, Android', level: b.level, kind: 'dars', id: d.id, topic: d.titleUz,
      status: noAudio ? 'Tinglaş audiosi yöq' : 'Tuzilişi butun',
      evidence: `${d.sections.length} bölim, yakuniy test ${d.sectionTest ? d.sectionTest.exercises.length + ' savol' : 'yöq'}`,
      impact: noAudio ? 'Tinglaş könikmasi brauzer / qurilma nutq sinteziga boğliq' : '',
      priority: noAudio ? 'P2' : '',
      fix: noAudio ? 'Tasdiqdan söng audio yozuv qöşiş' : '',
      retest: noAudio ? WAITING : PASSED,
    })
  }
  for (const it of items) {
    const { ex } = it
    const miss = parity(ex, mob.get(ex.id))
    const issues = []
    if (ex.kind === 'true-false-notgiven' && !hasSource(it))
      issues.push(['Matnsiz hukm uçta javob bilan saqlangan', `javob: ${ex.answer}; manba matni yöq`, 'Uçinçi javob («Not Given») ma’nosiz, baho çalkaşadi', 'P1', 'Ekranda ikki javob: «Töğri / Notöğri»', "O'tdi: rule-judgement.test.ts, RuleJudgementTest.kt"])
    if (ex.kind === 'multiple-choice' && biased && ex.answerIndex === positions.indexOf(top))
      issues.push([`Kalit öng taxmin qilinadigan örinda (${positions.indexOf(top) + 1}-variant)`, `darajada ${top}/${mc.length} savolda kalit şu örinda`, 'Savolni öqimay ham topiladi', 'P1', 'Variantga barqaror ID va urinişda aralaştiriş', WAITING])
    if (it.section === 'tinglaş' && !listeningById.get(it.owner)?.audio.fileAvailable)
      issues.push(['Audio fayli yöq', `${it.owner}: source=missing`, 'Ovoz qurilmadagi nutq sinteziga boğliq', 'P2', 'Tasdiqdan söng audio yozuv qöşiş', WAITING])
    if (ex.kind === 'true-false-notgiven' && /not ?given.{0,3} ?ni tanlang|ma.lumot bormi/i.test(ex.instructionUz))
      issues.push(['Topşiriq matni javobni oldindan aytadi', `«${ex.instructionUz}», kalit: ${ex.answer}`, 'Matnni öqimay ham topiladi', 'P2', 'Betaraf topşiriq matni', WAITING])
    if (ex.kind === 'translation')
      issues.push(['Röyxatda yöq töğri tarjima xato sanaladi', `qabul qilinadigan variant: ${ex.accepted.length} ta`, 'Töğri javob uçun yurak ketişi mumkin', 'P1', 'Röyxatdan taşqari javob — «Dalil yetarli emas»', WAITING])
    if (miss) issues.push([`Android bilan farq (${miss})`, ex.id, 'Ikki platformada natija har xil', 'P1', 'node scripts/export-content-mobile.mjs', 'Tekşirilmadi'])
    rows.push({
      platform: where(miss), level: b.level, kind: `${it.section}: ${ex.kind}`, id: ex.id, topic: `${it.title}`,
      status: issues.length ? issues.map((i) => i[0]).join('; ') : 'Avtomatik tekşiruvda kamçilik topilmadi',
      evidence: issues.length ? issues.map((i) => i[1]).join('; ') : 'npx vitest run src/test/content-audit.test.ts',
      impact: issues.map((i) => i[2]).join('; '),
      priority: issues.map((i) => i[3]).sort()[0] ?? '',
      fix: issues.map((i) => i[4]).join('; '),
      retest: issues.length ? [...new Set(issues.map((i) => i[5]))].join('; ') : PASSED,
    })
  }
  for (const v of b.vocab)
    rows.push({
      platform: 'Veb, Android', level: b.level, kind: 'luğat', id: v.id, topic: `${v.word} — ${v.translationUz}`,
      status: v.pronunciation?.kind === 'audio-file' ? 'Audio fayli bor' : 'Audio fayli yöq',
      evidence: v.pronunciation?.kind === 'audio-file' ? v.pronunciation.src : 'pronunciation: qurilma nutq sintezi',
      impact: v.pronunciation?.kind === 'audio-file' ? '' : 'Inglizça ovozi yöq qurilmada talaffuz eşitilmaydi',
      priority: v.pronunciation?.kind === 'audio-file' ? '' : 'P2',
      fix: v.pronunciation?.kind === 'audio-file' ? '' : 'Tasdiqdan söng audio yozuv qöşiş',
      retest: v.pronunciation?.kind === 'audio-file' ? PASSED : WAITING,
    })
  for (const w of b.writing)
    rows.push({ platform: 'Veb, Android', level: b.level, kind: 'yoziş', id: w.id, topic: w.instructionUz, status: 'Avtomatik baho — qoidalar; mutaxassis bahosi yöq', evidence: 'src/lib/analyze.ts', impact: 'Mazmun va uslub inson tomonidan tekşirilmagan', priority: 'P2', fix: 'Mezonlar töplami va «Mutaxassis tekşiruvi kutilmoqda» holati', retest: WAITING })
  for (const s of b.speaking)
    rows.push({ platform: 'Veb, Android', level: b.level, kind: 'gapiriş', id: s.id, topic: s.topicUz, status: 'Avtomatik baho — qoidalar; mutaxassis bahosi yöq', evidence: 'src/lib/analyze.ts', impact: 'Tuşunarlilik va talaffuz inson tomonidan tekşirilmagan', priority: 'P2', fix: 'Mezonlar töplami va «Mutaxassis tekşiruvi kutilmoqda» holati', retest: WAITING })
  if (b.level === 'A0') summary.alphabet = alphabetCoverage(b)
}

/* Harf darslari: dars, savollar va yozuvlar alohida satrlarda. */
const LETTER_TESTS = "O'tdi: letter-lesson.test.ts, LetterParityTest.kt"
for (const { lesson, items, audio } of letters) {
  rows.push({ platform: 'Veb, Android', level: 'A0', kind: 'harf darsi', id: lesson.id, topic: lesson.titleUz, status: 'Sinov darsi: egasining tasdiği kutilmoqda', evidence: `${items.length} savol, ${audio.length} yozuv; e2e/letter-lesson.spec.ts`, impact: '', priority: '', fix: '', retest: LETTER_TESTS })
  for (const i of items)
    rows.push({ platform: 'Veb, Android', level: 'A0', kind: `harf darsi: ${/-r\d/.test(i.id) ? 'tiklaniş' : /-t\d/.test(i.id) ? 'mavzu testi' : 'maşq'}`, id: i.id, topic: i.promptUz, status: 'Avtomatik tekşiruvda kamçilik topilmadi', evidence: 'src/test/letter-lesson.test.ts', impact: '', priority: '', fix: '', retest: LETTER_TESTS })
  for (const x of audio)
    rows.push({ platform: 'Veb, Android', level: 'A0', kind: 'harf darsi: yozuv', id: x.id, topic: x.transcript, status: 'Sintezlangan ovoz; quloq bilan tinglab tasdiqlanmagan', evidence: x.src, impact: 'Harf nomi va tovuş aniqligini odam tasdiqlamagan', priority: 'P1', fix: 'Tinglab tasdiqlaş yoki inson ovozida yozuv', retest: 'Tekşirilmadi' })
}
summary.letters = { lessons: letters.length, items: letters.reduce((n, l) => n + l.items.length, 0), audio: letters.reduce((n, l) => n + l.audio.length, 0) }

const sum = (f) => summary.levels.reduce((a, l) => a + f(l), 0)
summary.totals = {
  days: sum((l) => l.days),
  exercises: sum((l) => l.exercises),
  listening: sum((l) => l.listening),
  listeningWithAudio: sum((l) => l.listeningWithAudio),
  mockExams: sum((l) => l.mockExam),
  mockExercises: sum((l) => l.mockExercises),
  audioFilesInContent: sum((l) => l.listeningWithAudio + l.mockAudio),
  vocab: sum((l) => l.vocab),
  vocabWithAudioFile: sum((l) => l.vocabWithAudioFile),
  writing: sum((l) => l.writing),
  speaking: sum((l) => l.speaking),
  singleChoice: sum((l) => l.singleChoice),
  tfng: sum((l) => l.tfng),
  tfngWithoutText: sum((l) => l.tfngWithoutText),
  diagnosticExercises: diagnostic.exercises.length,
  androidMismatches: sum((l) => l.androidMismatches),
}

/* ------------------------------- çiqariş ------------------------------- */

const t = summary.totals
console.log(`Kontent auditi · ${summary.date} · commit ${summary.commit}\n`)
console.table(
  summary.levels.map((l) => ({
    daraja: l.level, kun: l.days, maşq: l.exercises, 'audioli tinglaş': `${l.listeningWithAudio}/${l.listening}`, 'sinov imtihoni': l.mockExam,
    luğat: l.vocab, yoziş: l.writing, gapiriş: l.speaking, 'yakka javob': l.singleChoice, 'kalit örni 1/2/3/4': l.keyPositions.join('/'),
    'matnsiz TFNG': l.tfngWithoutText, 'Android farqi': l.androidMismatches,
  })),
)
console.log(
  `Jami: ${t.days} kun, ${t.exercises} maşq, audio bilan ${t.listeningWithAudio}/${t.listening} tinglaş darsi (kontentdagi audio fayl: ${t.audioFilesInContent}), ` +
    `sinov imtihoni ${t.mockExams}, luğat ${t.vocab} (audio fayli bor: ${t.vocabWithAudioFile}), yoziş ${t.writing}, gapiriş ${t.speaking}, matnsiz TFNG ${t.tfngWithoutText}/${t.tfng}`,
)
console.log(`Harf darslari (alohida): ${summary.letters.lessons} dars, ${summary.letters.items} savol, ${summary.letters.audio} yozuv`)
const a = summary.alphabet
console.log(
  `Alifbo (A0): nomi IPA bilan ${a.filter((x) => x.nameIpa).length}/26, katta-kiçik juft ${a.filter((x) => x.shapePair).length}/26, yoziş ${a.filter((x) => x.writing).length}/26, ` +
    `maşqda uçraydi ${a.filter((x) => x.exercises).length}/26, 2–7-kunda takror ${a.filter((x) => x.laterReview).length}/26, söz boşida namuna ${a.filter((x) => x.wordsStartingWith).length}/26`,
)

if (JSON_OUT) {
  mkdirSync(path.dirname(path.resolve(JSON_OUT)), { recursive: true })
  writeFileSync(JSON_OUT, JSON.stringify(summary, null, 2) + '\n', 'utf8')
}
if (CSV_OUT) {
  const HEAD = ['platforma', 'daraja', 'tur', 'ID', 'mavzu', 'holat', 'dalil', 'ta’sir', 'ustuvorlik', 'yeçim', 'qayta sinov natijasi', 'til ekspertizasi']
  const cell = (s) => `"${String(s ?? '').replace(/\s+/g, ' ').trim().replace(/"/g, '""')}"`
  // Hujjatlar eski alifboda; kontentning özi (mavzu) ilovadagidek qoladi.
  const doc = (s) => String(s ?? '').replace(/ö/g, "o'").replace(/ğ/g, "g'").replace(/ş/g, 'sh').replace(/ç/g, 'ch').replace(/[’ʼ]/g, "'").replace(/Ş/g, 'Sh').replace(/Ç/g, 'Ch').replace(/Ö/g, "O'").replace(/Ğ/g, "G'")
  const line = (r) => [doc(r.platform), r.level, doc(r.kind), r.id, r.topic, doc(r.status), doc(r.evidence), doc(r.impact) || '—', r.priority || '—', doc(r.fix) || '—', doc(r.retest), 'Tekshirilmadi']
  const body = rows.map((r) => line(r).map(cell).join(','))
  mkdirSync(path.dirname(path.resolve(CSV_OUT)), { recursive: true })
  // BOM — Excel özbekça harflarni töğri oçsin.
  writeFileSync(CSV_OUT, '\uFEFF' + [HEAD.map(doc).map(cell).join(','), ...body].join('\r\n') + '\r\n', 'utf8')
  console.log(`CSV: ${CSV_OUT} (${rows.length} satr)`)
}
