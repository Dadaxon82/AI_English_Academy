#!/usr/bin/env node
/**
 * Harf darslari audiosini yaratadi: `src/content/a0/letters/audio.ts` reyestridan
 * `public/audio/a0-p1-XX.wav` fayllariga.
 *
 *   node scripts/build-letter-audio.mjs [--force]
 *
 * Talab: Windows (System.Speech) va «Microsoft Zira Desktop» ovozi. Ovoz
 * topilmasa boshqa ovoz bilan almashtirilmaydi, skript xato bilan to'xtaydi.
 * Harf nomi va tovush IPA bo'yicha aytiladi, shuning uchun «A» artikl kabi
 * o'qilib qolmaydi. Natija: 22 050 Hz, mono, 16 bit, chetidagi jimlik kesilgan,
 * balandligi tenglashtirilgan.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const force = process.argv.includes('--force')
const RATE = 22050

async function registry() {
  const out = path.join(os.tmpdir(), `aea-letters-${process.pid}.cjs`)
  await build({ entryPoints: [path.join(ROOT, 'src/content/a0/letters/audio.ts')], bundle: true, format: 'cjs', platform: 'node', outfile: out, logLevel: 'error' })
  try {
    return createRequire(import.meta.url)(out).LETTER_AUDIO
  } finally {
    fs.rmSync(out, { force: true })
  }
}

const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const phoneme = (ipa, text) => `<phoneme alphabet="ipa" ph="${ipa}">${xml(text)}</phoneme>`

function ssml(a) {
  let body = xml(a.transcript)
  if (a.kind === 'letter-name' || a.kind === 'sound') body = phoneme(a.ipa, a.transcript)
  // Ibora harf nomi bilan boshlanadi («A, as in apple.»): birinchi harf nomi IPA bilan.
  if (a.kind === 'phrase') body = a.transcript.replace(/^([A-Z]),/, (_, l) => `${phoneme('eɪ', l)}<break time="250ms"/>`)
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><prosody rate="-15%">${body}</prosody></speak>`
}

/** Barcha matnlarni bitta PowerShell jarayonida o'qitamiz (har fayl uchun alohida ochish sekin). */
function synthesize(items, dir) {
  const jobs = path.join(dir, 'jobs.json')
  const ps1 = path.join(dir, 'tts.ps1')
  fs.writeFileSync(jobs, JSON.stringify(items.map((a) => ({ out: path.join(dir, `${a.id}.wav`), ssml: ssml(a) }))), 'utf8')
  fs.writeFileSync(
    ps1,
    `\uFEFF$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(${RATE}, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice('Microsoft Zira Desktop')
$jobs = Get-Content -Raw -Encoding UTF8 '${jobs.replace(/'/g, "''")}' | ConvertFrom-Json
foreach ($j in $jobs) { $s.SetOutputToWaveFile($j.out, $fmt); $s.SpeakSsml($j.ssml); $s.SetOutputToNull() }
$s.Dispose()
`,
    'utf8',
  )
  const r = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1], { encoding: 'utf8', timeout: 120_000 })
  if (r.status !== 0) throw new Error(`SAPI xatosi: ${(r.stderr || r.stdout || r.error?.message || '').trim().slice(0, 400)}`)
}

function samples(file) {
  const b = fs.readFileSync(file)
  let p = 12
  while (p + 8 <= b.length) {
    const size = b.readUInt32LE(p + 4)
    if (b.toString('ascii', p, p + 4) === 'data') {
      const n = Math.min(size, b.length - p - 8) >> 1
      return Float64Array.from({ length: n }, (_, i) => b.readInt16LE(p + 8 + i * 2) / 32768)
    }
    p += 8 + size + (size % 2)
  }
  throw new Error(`${file}: data qismi yo'q`)
}

/** Chetidagi jimlikni kesish, −3 dB ga tenglashtirish, boshida 60 ms va oxirida 120 ms jimlik qoldirish. */
function finish(x) {
  const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
  if (peak < 0.01) throw new Error("ovoz yo'q (jim fayl)")
  const gate = peak * 0.02
  let a = 0
  let z = x.length - 1
  while (a < z && Math.abs(x[a]) < gate) a++
  while (z > a && Math.abs(x[z]) < gate) z--
  const body = x.slice(a, z + 1)
  const fade = Math.min(110, body.length >> 2)
  const out = new Float64Array(Math.round(RATE * 0.06) + body.length + Math.round(RATE * 0.12))
  body.forEach((v, i) => {
    const edge = Math.min(1, i / fade, (body.length - 1 - i) / fade)
    out[Math.round(RATE * 0.06) + i] = (v / peak) * 0.707 * edge
  })
  return out
}

function wav(x) {
  const b = Buffer.alloc(44 + x.length * 2)
  b.write('RIFF', 0)
  b.writeUInt32LE(36 + x.length * 2, 4)
  b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(1, 22)
  b.writeUInt32LE(RATE, 24)
  b.writeUInt32LE(RATE * 2, 28)
  b.writeUInt16LE(2, 32)
  b.writeUInt16LE(16, 34)
  b.write('data', 36)
  b.writeUInt32LE(x.length * 2, 40)
  x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2))
  return b
}

const all = await registry()
const todo = all.filter((a) => force || !fs.existsSync(path.join(ROOT, 'public', a.src)))
if (todo.length > 0) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aea-letter-audio-'))
  try {
    synthesize(todo, dir)
    for (const a of todo) {
      const buf = wav(finish(samples(path.join(dir, `${a.id}.wav`))))
      fs.writeFileSync(path.join(ROOT, 'public', a.src), buf)
      console.log(`  ${a.id}  ${((buf.length - 44) / 2 / RATE).toFixed(2)} s  ${(buf.length / 1024).toFixed(0)} KB  ${a.kind}`)
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
console.log(`Harf audiosi: ${todo.length} ta yaratildi, ${all.length - todo.length} ta mavjud edi.`)
