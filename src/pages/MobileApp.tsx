/**
 * «Mobil ilova» (`/mobile-app`): Android APK va örnatiş yöriqnomasi.
 * Yuklab oliş menyu bosilganda boşlanadi (`lib/apk.ts`); sahifadagi tugma — qayta yuklaş uçun.
 */
import InstallAppCard from '../components/InstallAppCard'
import { Button, Card, Chip, InfoBanner } from '../components/ui'
import { RELEASES_URL, startApkDownload } from '../lib/apk'
import { assetUrl } from '../lib/audio'
import { isIos } from '../lib/install'

export default function MobileApp() {
  const ios = isIos()
  return (
    <div className="grid gap-4 sm:gap-5 content-start">
      <Card as="section" className="flex flex-wrap items-center gap-4">
        <img src={assetUrl('/icons/icon-192.png')} alt="" width={72} height={72} className="rounded-2xl shrink-0" />
        <div className="flex-1 min-w-52 grid gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">Mobil ilova</h1>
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
          <InfoBanner tone="warn">
            <strong>Telefoningizda 1.3.0 yoki undan eski ilova bormi?</strong> Yangi ilova uning ustiga örnatilmaydi: eskisini bir
            marta öçiriş kerak. Akkauntga kirib işlagan bölsangiz, avval eski ilovada internet yoniq holda sinxronlaş tugaşini
            kuting: natijalar akkauntingizda qoladi. Akkauntsiz yiğilgan natijalar eski ilova bilan birga öçadi. 1.6.0 dan
            boşlab ilova öçirmasdan yangilanadi.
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
                Versiya raqami, yangiliklar va faylning SHA-256 belgisi
              </a>
            </p>
          </Card>
        </>
      )}
    </div>
  )
}
