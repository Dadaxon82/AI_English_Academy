/**
 * «Mobil ilova» (`/mobile-app`): Android APK va örnatiş yöriqnomasi.
 * Yuklab oliş menyu bosilganda boşlanadi (`lib/apk.ts`); sahifadagi tugma — qayta yuklaş uçun.
 */
import { useEffect, useState } from 'react'
import InstallAppCard from '../components/InstallAppCard'
import { Button, Card, Chip, InfoBanner } from '../components/ui'
import { fetchReleases, RELEASES_URL, startApkDownload, type ApkRelease } from '../lib/apk'
import { assetUrl } from '../lib/audio'
import { isIos } from '../lib/install'

function Changes({ items }: { items: string[] }) {
  return (
    <ul className="list-disc pl-5 grid gap-1.5 text-sm">
      {items.map((c) => (
        <li key={c}>{c}</li>
      ))}
    </ul>
  )
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('uz-UZ')

export default function MobileApp() {
  const ios = isIos()
  // null — yuklanmoqda; böş — GitHub javob bermadi (oflayn, sörovlar çeklovi)
  const [releases, setReleases] = useState<ApkRelease[] | null>(null)
  useEffect(() => {
    if (ios) return
    const ctl = new AbortController()
    fetchReleases(ctl.signal)
      .then(setReleases)
      .catch(() => !ctl.signal.aborted && setReleases([]))
    return () => ctl.abort()
  }, [ios])
  const latest = releases?.[0]
  const older = releases?.slice(1).filter((r) => r.changes.length > 0) ?? []
  return (
    <div className="grid gap-4 sm:gap-5 content-start">
      <Card as="section" className="flex flex-wrap items-center gap-4">
        <img src={assetUrl('/icons/icon-192.png')} alt="" width={72} height={72} className="rounded-2xl shrink-0" />
        <div className="flex-1 min-w-52 grid gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">Mobil ilova</h1>
            {latest && <Chip tone="ok">Versiya {latest.version}</Chip>}
            <Chip tone="brand">Android 8.0+</Chip>
          </div>
          <p className="text-sm muted">
            {ios
              ? 'APK fayl faqat Android uçun: iPhone va iPad uni oça olmaydi, şuning uçun yuklab oliş boşlanmadi.'
              : 'AI English Academy’ning Android ilovasi (APK, 20 MB dan ortiq). Yuklab oliş boşlanmagan bölsa, tugmani bosing.'}
          </p>
        </div>
        {!ios && <Button onClick={startApkDownload}>APK yuklab oliş</Button>}
      </Card>

      {ios ? (
        <InstallAppCard />
      ) : (
        <>
          {latest && latest.changes.length > 0 && (
            <Card as="section" className="grid gap-3">
              <h2 className="font-bold">{latest.version} versiyada nima yangi</h2>
              <p className="text-xs muted">Çiqqan sana: {fmtDate(latest.date)}</p>
              <Changes items={latest.changes} />
              {older.length > 0 && (
                <details className="text-sm">
                  <summary className="cursor-pointer font-semibold">Oldingi versiyalarda nima özgargan</summary>
                  <div className="grid gap-4 mt-3">
                    {older.map((r) => (
                      <div key={r.version} className="grid gap-1.5">
                        <h3 className="font-semibold">
                          {r.version} <span className="muted font-normal">· {fmtDate(r.date)}</span>
                        </h3>
                        <Changes items={r.changes} />
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </Card>
          )}
          {releases && !latest && (
            <InfoBanner tone="muted">
              Versiya raqamini yuklab bölmadi. Tugma baribir eng yangi versiyani beradi, raqamini{' '}
              <a href={RELEASES_URL} target="_blank" rel="noopener noreferrer" className="underline">
                GitHub’da
              </a>{' '}
              körasiz.
            </InfoBanner>
          )}
          <InstallAppCard />
          <InfoBanner tone="warn">
            <strong>Telefoningizda eski ilova bormi?</strong> 1.3.0 dan yangi bölsa, öçirmang: yangi versiya uning ustiga
            örnatiladi. 1.3.0 yoki undan eski bölsa, ustiga örnatilmaydi: uni bir marta öçiriş kerak. Akkauntga kirib işlagan bölsangiz, avval eski ilovada internet yoniq holda sinxronlaş tugaşini
            kuting: natijalar akkauntingizda qoladi. Akkauntsiz yiğilgan natijalar eski ilova bilan birga öçadi.
          </InfoBanner>
          <Card as="section" className="grid gap-3">
            <h2 className="font-bold">Android’da örnatiş</h2>
            <ol className="list-decimal pl-5 grid gap-2 text-sm">
              <li>Kompyuterda yuklab olgan bölsangiz, faylni telefonga ötkazing.</li>
              <li>Yuklanganlar (Downloads) papkasidan «app-release.apk» faylini oçing.</li>
              <li>Android ruxsat sörasa, şu brauzer yoki fayl menejeri uçun noma’lum ilovalarni örnatişga ruxsat bering.</li>
              <li>«Örnatiş» (Install) tugmasini bosib tasdiqlang. Örnatilgaç, bu ruxsatni qayta öçirib qöyişingiz mumkin.</li>
            </ol>
            <p className="text-xs muted">
              Ilova Google Play’da emas, GitHub’da tarqatiladi, şuning uçun Android ogohlantiriş çiqarişi mumkin.{' '}
              <a href={RELEASES_URL} target="_blank" rel="noopener noreferrer" className="underline">
                Reliz sahifasi va faylning SHA-256 belgisi
              </a>
            </p>
          </Card>
        </>
      )}
    </div>
  )
}
