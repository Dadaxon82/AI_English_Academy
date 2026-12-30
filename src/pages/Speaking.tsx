/**
 * Speaking — mikrofon orqali yozish, transkripsiya, tahlil.
 *
 * Talablar: mikrofon ruxsat holatini tekshirish; yozishni boshlash/
 * tugatish/qayta eshitish; transkripsiya mavjud bo'lsa nutqni matnga
 * aylantirish; ovoz foydalanuvchi roziligisiz serverga yuborilmaydi;
 * audio ishlamasa matnli muqobil usul; baho rasmiy imtihon natijasi
 * emasligi ko'rsatiladi.
 */

import AudioPlayer from '../components/AudioPlayer'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button, Card, Chip, EmptyState, InfoBanner, LoadingBlock, SuccessBanner } from '../components/ui'
import { useStore } from '../lib/storeContext'
import { LessonStartCard, SpeakingLesson } from '../components/SectionLessons'
import { speakingLesson } from '../lib/lessons'
import { getBundle } from '../content'
import { formatDuration } from '../lib/timer'
import type { SpeakingTask } from '../content/types'

type RecState = 'idle' | 'recording' | 'ready' | 'denied' | 'unsupported'

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null
  onerror: ((e: { error?: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}

type RecognizerCtor = new () => SpeechRecognitionLike

function getRecognizer(): RecognizerCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecognizerCtor; webkitSpeechRecognition?: RecognizerCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export default function Speaking() {
  const { data, ready } = useStore()
  const [params, setParams] = useSearchParams()
  const bundle = getBundle(data.settings.currentLevel)
  const tasks: SpeakingTask[] = [
    ...bundle.speaking,
    ...(bundle.mockExam?.sections.flatMap((s) => (s.speakingTask ? [s.speakingTask] : [])) ?? []),
  ]
  const selectedId = params.get('task') ?? tasks[0]?.id ?? ''
  const task = tasks.find((t) => t.id === selectedId)

  const [lesson, setLesson] = useState(false)

  if (!ready) return <LoadingBlock label="Gapiriş ma'lumotlari yuklanmoqda…" />

  if (tasks.length === 0) {
    return <EmptyState title="Gapiriş topşiriqlari topilmadi" body="Uşbu daraja uçun kontent hali yuklanmagan." />
  }

  const history = data.speaking.filter((s) => s.taskId === selectedId)

  if (lesson && task) return <SpeakingLesson task={task} onClose={() => setLesson(false)} />

  return (
    <div className="grid gap-4">
      <Card className="grid gap-3">
        <h1 className="text-xl font-bold">Gapiriş</h1>
        <p className="muted text-sm">
          Kunlik mavzu va savollar. Ovoz yozuvi faqat şu brauzer seansida turadi (sahifa yopilsa öçadi) —
          roziligingizsiz serverga heç qaçon yuborilmaydi.
        </p>
        <p className="text-sm">
          <Link to="/conversation" className="font-semibold underline">
            Suhbatdoş bilan rol öynaş →
          </Link>{' '}
          <Link to="/pronunciation" className="font-semibold underline ml-2">
            Talaffuz maşqi →
          </Link>
        </p>
        <div className="flex flex-wrap gap-1.5">
          {tasks.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={selectedId === t.id}
              onClick={() => setParams({ task: t.id })}
              className={`chip cursor-pointer ${selectedId === t.id ? '!border-[var(--accent)] !text-[var(--accent)] font-bold' : ''}`}
            >
              {t.level} · {t.topicUz}
            </button>
          ))}
        </div>
      </Card>

      {task && (
        <LessonStartCard
          kicker="Gapiriş darsi"
          title={task.topicUz}
          body="Gaplarni tinglab ovoz çiqarib takrorlang, söng savolga javob bering"
          steps={speakingLesson(task)}
          onStart={() => setLesson(true)}
        />
      )}

      {/* `key` — boşqa mavzuga ötilsa yozuv töxtaydi va oldingi javob maydonlari tozalanadi. */}
      {task && <Recorder key={task.id} task={task} history={history} />}
    </div>
  )
}

function Recorder({ task, history }: { task: SpeakingTask; history: ReturnType<typeof useStore>['data']['speaking'] }) {
  const { actions } = useStore()
  const [recState, setRecState] = useState<RecState>('idle')
  const [seconds, setSeconds] = useState(0)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [transcript, setTranscript] = useState('')
  const [textAnswer, setTextAnswer] = useState('')
  const [engineUsed, setEngineUsed] = useState<'browser-speech' | 'none'>('none')
  const [recError, setRecError] = useState<string | null>(null)
  const [saved, setSaved] = useState<'analyzed' | 'saved' | null>(null)

  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<number | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const urlRef = useRef<string | null>(null)

  const aliveRef = useRef(true)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      if (timerRef.current) window.clearInterval(timerRef.current)
      recorderRef.current?.stop() // `onstop` mikrofonni böşatadi
      recorderRef.current = null
      recognitionRef.current?.stop()
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [])

  // Foydalanuvchi roziligi faqat yozishni bosganda so'raladi.
  const startRecording = async () => {
    setSaved(null)
    setTranscript('')
    setRecError(null)
    setAudioUrl(null)

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecState('unsupported')
      setRecError('Bu brauzer audio yozişni qöllab-quvvatlamaydi — matnli usuldan foydalaning.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!aliveRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const rec = new MediaRecorder(stream)
      chunksRef.current = []
      rec.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data)
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        if (!aliveRef.current) return
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' })
        const url = URL.createObjectURL(blob)
        if (urlRef.current) URL.revokeObjectURL(urlRef.current)
        urlRef.current = url
        setAudioUrl(url)
      }
      rec.start()
      recorderRef.current = rec
      setRecState('recording')
      setSeconds(0)
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000)

      // Transkripsiya: brauzer qo'llasa ishlatiladi, aks holda "mavjud emas".
      const Ctor = getRecognizer()
      if (Ctor) {
        const r = new Ctor()
        r.lang = 'en-US'
        r.continuous = true
        r.interimResults = true
        r.onresult = (e) => {
          let final = ''
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const res = e.results[i]
            if (res?.isFinal) final += res[0].transcript + ' '
          }
          if (!final) return
          setTranscript((t) => (t + ' ' + final).trim())
          setSaved(null)
        }
        r.onerror = (e) => {
          if (e.error === 'not-allowed') setRecError('Mikrofon ruxsati berilmadi — matnli usulni işlating.')
          else if (e.error === 'no-speech') setRecError('Ovoz eşitilmadi. Mikrofonni tekşiring.')
        }
        r.onend = () => {
          setEngineUsed((cur) => (cur === 'none' ? 'none' : cur))
        }
        recognitionRef.current = r
        setEngineUsed('browser-speech')
        try {
          r.start()
        } catch {
          setEngineUsed('none')
        }
      } else {
        setEngineUsed('none')
      }
    } catch {
      setRecState('denied')
      setRecError('Mikrofonga ruxsat berilmadi. Brauzer sozlamalaridan ruxsat bering yoki matnli usuldan foydalaning.')
    }
  }

  const stopRecording = () => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    recorderRef.current?.stop()
    recorderRef.current = null
    recognitionRef.current?.stop()
    recognitionRef.current = null
    setRecState('ready')
  }

  const canRecordButDenied = recState === 'denied' || recState === 'unsupported'
  // Brauzer imkoniyati (ma'lumot emas) — render paytida o'qish xavfsiz.
  const transcribeSupported = getRecognizer() !== null

  return (
    <Card className="grid gap-4">
      <div>
        <Chip tone="brand">{task.topicUz}</Chip>
        <p className="mt-2 text-base font-medium">{task.questionEn}</p>
        {task.hintUz && <p className="text-sm muted mt-1">{task.hintUz}</p>}
      </div>

      <div className="rounded-xl bg-[var(--panel-2)] p-3.5 grid gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {recState !== 'recording' ? (
            <Button onClick={() => void startRecording()} disabled={false}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <circle cx="12" cy="12" r="7" />
              </svg>
              Yozişni boşlaş
            </Button>
          ) : (
            <Button variant="danger" onClick={stopRecording}>
              Töxtatiş ({formatDuration(seconds)})
            </Button>
          )}
          {recState === 'recording' && <span className="text-xs text-[var(--bad)] animate-pulse">● Yozilmoqda…</span>}
          {engineUsed === 'browser-speech' && recState === 'recording' && <Chip tone="ok">Transkripsiya faol</Chip>}
          {engineUsed === 'none' && recState === 'recording' && <Chip tone="warn">Transkripsiya mavjud emas</Chip>}
        </div>

        {audioUrl && (
          <div className="grid gap-1.5">
            <label className="text-xs font-semibold muted">Yozuvni qayta tinglaş</label>
            <AudioPlayer src={audioUrl} title="Sizning yozuvingiz" />
          </div>
        )}

        {/* Safari / Firefox: SpeechRecognition yo'q — oldindan ochiq aytiladi (yozib bo'lgandan keyin emas). */}
        {!transcribeSupported && recState !== 'unsupported' && recState !== 'denied' && (
          <InfoBanner tone="muted">
            Bu brauzer nutqni matnga aylantirmaydi (masalan, Safari yoki Firefox). Ovozingizni yozib, qayta tinglaşingiz
            mumkin, lekin baho uçun javobingizni pastdagi matn maydoniga ham yozing. Chrome yoki Edge’da transkript
            avtomatik böladi.
          </InfoBanner>
        )}
        {recError && <InfoBanner tone="warn">{recError}</InfoBanner>}
        {canRecordButDenied && <InfoBanner tone="warn">Mikrofon mavjud emas — quyidagi matnli maydondan foydalaning.</InfoBanner>}

        <div className="flex flex-wrap gap-2 text-xs muted">
          <span>Maqsad: {task.targetSeconds}s (kamida {task.minSeconds}s)</span>
          <span>Hozir: {formatDuration(seconds)}</span>
          {engineUsed === 'browser-speech' && <Chip tone="ok">Transkripsiya: brauzer</Chip>}
        </div>

        {transcript && (
          <div>
            <div className="text-xs font-semibold muted mb-1">Transkript (avtomatik)</div>
            <textarea
              value={transcript}
              onChange={(e) => {
                  setTranscript(e.target.value)
                  setSaved(null)
                }}
              rows={4}
              className="w-full rounded-xl border bg-[var(--panel)] p-3 text-sm"
              aria-label="Transkript"
            />
          </div>
        )}

        <div>
          <div className="text-xs font-semibold muted mb-1">
            Matnli javob {transcript ? '(qöşimça)' : '(muqobil usul)'}
          </div>
          <textarea
            value={textAnswer}
            onChange={(e) => {
                setTextAnswer(e.target.value)
                setSaved(null)
              }}
            rows={4}
            placeholder={task.textAlternative}
            className="w-full rounded-xl border bg-[var(--panel)] p-3 text-sm"
            aria-label="Matnli javob"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {recState === 'ready' && (
            <Button variant="ghost" onClick={() => void startRecording()}>
              Qayta yoziş
            </Button>
          )}
          {/* BUG: transkript bo'lmasa tugma o'chib qolardi — brauzeri
              transkripsiyani qo'llab-quvvatlamasa (Firefox) yozib
              olingan audio butunlay yo'qolardi. Endi yozuv bo'lsa ham
              saqlanadi. */}
          <Button
            variant="secondary"
            disabled={saved !== null || recState === 'recording' || (!transcript.trim() && !textAnswer.trim() && recState !== 'ready')}
            onClick={() => {
              const session = actions.addSpeaking({
                taskId: task.id,
                transcript: transcript || null,
                engine: engineUsed === 'browser-speech' ? 'browser-speech' : 'none',
                durationSec: seconds,
                audioStored: Boolean(audioUrl),
                textAnswer: textAnswer || null,
              })
              setSaved(session.analysis ? 'analyzed' : 'saved')
            }}
          >
            Saqlaş va tahlil
          </Button>
        </div>

        {saved === 'analyzed' && <SuccessBanner>Javob saqlandi va tahlil qilindi (pastda).</SuccessBanner>}
        {saved === 'saved' && (
          <InfoBanner tone="warn">
            Yozuv saqlandi, lekin tahlil qilinmadi: transkript yöq. Tahlil uçun javobingizni matnli maydonga ham
            yozing.
          </InfoBanner>
        )}
      </div>

      <LastAttempts history={history} />
    </Card>
  )
}

function LastAttempts({ history }: { history: ReturnType<typeof useStore>['data']['speaking'] }) {
  if (history.length === 0) {
    return <EmptyState title="Tarix böş" body="Birinçi javobingizni yozing — statistika şu yerda paydo böladi." />
  }
  return (
    <Card className="grid gap-3">
      <h2 className="font-bold">Bu mavzudagi javoblar</h2>
      {[...history].reverse().map((s) => (
        <div key={s.id} className="rounded-xl border p-3 grid gap-2">
          <div className="flex flex-wrap gap-2 text-xs">
            <Chip>{s.durationSec}s</Chip>
            <Chip>{s.transcriptionEngine === 'browser-speech' ? 'Brauzer transkripsiyasi' : 'Transkripsiya yöq'}</Chip>
            {/* Ovoz hech qayerda saqlanmaydi (faqat yozilgan sahifada eshitiladi) —
                eski "Ovoz qurilmada" yozuvi sahifa yangilangach noto'g'ri edi. */}
            <Chip>{s.audioBlobStored ? 'Ovoz yozilgan (saqlanmaydi)' : 'Ovozsiz javob'}</Chip>
          </div>
          {s.transcript && <p className="text-sm italic">“{s.transcript}”</p>}
          {s.textAnswer && <p className="text-sm whitespace-pre-wrap">{s.textAnswer}</p>}
          {s.analysis && (
            <div className="grid sm:grid-cols-4 gap-2 text-center">
              {(
                [
                  // Matnli javobda ravonlik o'lchanmaydi — "0/5" deb ko'rsatish yolg'on bo'lardi.
                  ['Ravonlik', s.analysis.mode === 'text' ? null : s.analysis.fluency],
                  ['Luğat', s.analysis.lexis],
                  ['Grammatika', s.analysis.grammar],
                  [s.analysis.mode === 'text' ? 'Hajm' : 'Davomiylik', s.analysis.length],
                ] as const
              ).map(([label, v]) => (
                <div key={label} className="rounded-lg bg-[var(--panel-2)] p-2">
                  <div className="text-[10px] muted">{label}</div>
                  <div className="font-bold tabular-nums">{v === null ? '—' : `${v}/5`}</div>
                </div>
              ))}
            </div>
          )}
          {s.analysis && (
            <>
              <ul className="text-sm list-disc pl-5">
                {s.analysis.notesUz.map((n) => <li key={n}>{n}</li>)}
              </ul>
              <p className="text-[11px] muted">{s.analysis.disclaimerUz}</p>
            </>
          )}
        </div>
      ))}
    </Card>
  )
}
