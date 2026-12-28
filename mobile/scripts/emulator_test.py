"""
Android emulyatorida örnatiş sinovi (`.github/workflows/android-emulator.yml`).

  python3 mobile/scripts/emulator_test.py <papka>

Papkada: live.apk (saytdagi doimiy manzildan), old.apk (1.3.0, eski kalit),
base.apk va next.apk (şu kod, bir xil vaqtinça kalit, next versionCode kattaroq).
Tekşiriladi:
  1. live.apk Android'ning öz örnatiş oynasi orqali, «Install» bosilib örnatiladi;
  2. ilova oçiladi, mehmon röyxatdan ötadi, asosiy ekranlar oçiladi, qulamaydi;
  3. eski kalitli 1.3.0 ustiga live.apk örnatilMAYDI (saytdagi ogohlantiriş rost);
  4. base -> next yangilanişida saqlangan ma'lumot bayt-ma-bayt qoladi.
Ovoz sifati, mikrofon va hisob bilan sinxronlaş bu yerda sinalmaydi.
"""
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

PKG = 'com.dadaxon.aienglishacademy'
OUT = Path(sys.argv[1])
SHOTS = OUT / 'shots'
RES = Path(__file__).resolve().parents[1] / 'app/src/main/res/values'
S = {e.get('name'): ''.join(e.itertext()).replace("\\'", "'") for f in RES.glob('*.xml') for e in ET.parse(f).getroot().iter('string')}


def adb(*args, check=True):
    r = subprocess.run(['adb', *args], capture_output=True, text=True, timeout=180)
    if check and r.returncode:
        sys.exit(f'XATO: adb {args}: {r.stdout}{r.stderr}')
    return r.stdout + r.stderr


def nodes():
    for _ in range(5):
        adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml', check=False)
        raw = adb('exec-out', 'cat', '/sdcard/ui.xml', check=False)
        try:
            return [n.attrib for n in ET.fromstring(raw).iter('node')]
        except ET.ParseError:
            time.sleep(1)
    sys.exit('XATO: ekran tuzilişi öqilmadi')


def shot(name):
    SHOTS.mkdir(exist_ok=True)
    png = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True, timeout=60).stdout
    (SHOTS / f'{name}.png').write_bytes(png)


def find(text, timeout=20, scroll=False):
    """Matni aynan şunday elementning markazi; topilmasa sinov yiqiladi."""
    end = time.time() + timeout
    while time.time() < end:
        for n in nodes():
            if text.lower() in (n['text'].lower(), n['content-desc'].lower()):
                x1, y1, x2, y2 = map(int, re.findall(r'\d+', n['bounds']))
                if x2 > x1 and y2 > y1:
                    return (x1 + x2) // 2, (y1 + y2) // 2
        if scroll:
            adb('shell', 'input', 'swipe', '500', '1300', '500', '700', '400')
        time.sleep(0.5)
    shot('xato')
    sys.exit(f'XATO: «{text}» ekranda topilmadi. Bor: {[n["text"] for n in nodes() if n["text"]]}')


def tap(text, **kw):
    x, y = find(text, **kw)
    adb('shell', 'input', 'tap', str(x), str(y))
    time.sleep(1)


def alive(where):
    crash = adb('logcat', '-d', '-b', 'crash')
    if PKG in crash:
        sys.exit(f'XATO: ilova quladi ({where}):\n{crash}')
    if not adb('shell', 'pidof', PKG, check=False).strip():
        sys.exit(f'XATO: ilova işlamayapti ({where})')


def launch():
    adb('shell', 'am', 'start', '-W', '-n', f'{PKG}/.MainActivity')
    find(S['auth_btn_guest'], scroll=True, timeout=40)
    alive('işga tuşiş')


def onboard():
    tap(S['auth_btn_guest'], scroll=True)
    for _ in range(3):
        tap(S['next'], scroll=True)
    tap(S['onb_diag_skip'], scroll=True)
    tap(S['next'], scroll=True)
    tap(S['onb_begin'], scroll=True)
    find(S['nav_progress'])
    alive('röyxatdan ötiş')


def version():
    d = adb('shell', 'dumpsys', 'package', PKG)
    return re.search(r'versionCode=(\d+)', d)[1], re.search(r'versionName=(\S+)', d)[1]


def saved():
    return adb('exec-out', 'cat', f'/data/data/{PKG}/shared_prefs/aea.xml')


def system_install(apk):
    """Foydalanuvçi yöli: Files -> Downloads'dagi fayl -> ruxsat -> tizim oynasida Install."""
    # Yoqilgandan keyin umumiy xotira bir oz keç oçiladi
    adb('shell', 'until touch /sdcard/Download/.t 2>/dev/null; do sleep 1; done; rm /sdcard/Download/.t')
    adb('push', str(apk), '/sdcard/Download/app-release.apk')
    adb('shell', 'content', 'call', '--uri', 'content://media', '--method', 'scan_volume', '--arg', 'external_primary', check=False)
    adb('shell', 'am', 'start', '-W', '-a', 'android.intent.action.VIEW_DOWNLOADS')
    tap('app-release.apk', timeout=60)
    # Files ilovasiga «noma'lum ilovalarni örnatiş» ruxsati hali berilmagan — Android özi söraydi
    tap('Settings', timeout=40)
    tap('Allow from this source', timeout=40)
    for _ in range(5):  # ruxsat sahifasidan örnatiş oynasiga qaytiş
        if not any(n['text'] == 'Allow from this source' for n in nodes()):
            break
        adb('shell', 'input', 'keyevent', 'BACK')
        time.sleep(3)
    find('Install', timeout=40)
    shot('1-tizim-ornatish-oynasi')
    if PKG in adb('shell', 'pm', 'list', 'packages', PKG):
        sys.exit('XATO: ilova tasdiqsiz örnatilib qoldi')
    tap('Install')
    find('Open', timeout=90)
    shot('2-ornatildi')


adb('logcat', '-b', 'all', '-c', check=False)

print('1) Tizim oynasi orqali örnatiş')
system_install(OUT / 'live.apk')
code, name = version()
print(f'   örnatildi: {name} (versionCode {code})')

print('2) İşga tuşiş va ekranlar')
launch()
shot('3-kirish')
onboard()
shot('4-bosh-sahifa')
for i, tab in enumerate(['nav_path', 'nav_vocab', 'nav_progress', 'nav_settings', 'nav_dashboard']):
    tap(S[tab])
    time.sleep(1)
    shot(f'5-{i}-{tab}')
    alive(S[tab])
for i, row in enumerate(['quick_dash_start', 'dlg_dash_title', 'com_title', 'conv_title', 'pron_title']):
    tap(S[row], scroll=True, timeout=60)
    time.sleep(1)
    shot(f'6-{i}-{row}')
    alive(S[row])
    for _ in range(3):  # klaviatura oçiq bölsa, birinçi «orqaga» faqat uni yopadi
        adb('shell', 'input', 'keyevent', 'BACK')
        time.sleep(1)
        if any(n['text'] == S['nav_progress'] for n in nodes()):
            break
    find(S['nav_progress'])
    adb('shell', 'input', 'swipe', '500', '700', '500', '1500', '150')
print('   tasodifiy 2000 ta harakat (monkey)')
out = adb('shell', 'monkey', '-p', PKG, '-s', '42', '--throttle', '40', '--pct-syskeys', '0', '2000')
if 'Events injected: 2000' not in out:
    sys.exit(f'XATO: monkey tugamadi:\n{out[-3000:]}')
if PKG in adb('logcat', '-d', '-b', 'crash'):
    sys.exit('XATO: monkey paytida ilova quladi:\n' + adb('logcat', '-d', '-b', 'crash'))
adb('uninstall', PKG)

print('3) Eski kalitli 1.3.0 ustiga örnatiş rad etilişi')
adb('install', str(OUT / 'old.apk'))
out = adb('install', '-r', str(OUT / 'live.apk'), check=False)
if 'INSTALL_FAILED_UPDATE_INCOMPATIBLE' not in out:
    sys.exit(f'XATO: kutilgan rad etiş kelmadi: {out}')
adb('uninstall', PKG)

print("4) Yangilanişda ma'lumot saqlanişi")
adb('install', str(OUT / 'base.apk'))
launch()
onboard()
time.sleep(2)
adb('shell', 'am', 'force-stop', PKG)
adb('root')  # yozilgan ma'lumotni öqiş uçun (faqat emulyatorda mumkin)
adb('wait-for-device')
before, old_version = saved(), version()
if 'onboardedAt' not in before:
    sys.exit("XATO: yangilaşdan oldin ma'lumot yozilmagan")
adb('install', '-r', str(OUT / 'next.apk'))
if version() == old_version:
    sys.exit('XATO: versiya özgarmadi')
if saved() != before:
    sys.exit("XATO: yangilanişda ma'lumot özgardi")
launch()
tap(S['auth_btn_guest'], scroll=True)
find(S['nav_progress'])  # röyxatdan ötiş qayta söralmaydi
shot('7-yangilangandan-keyin')
alive('yangilanişdan keyin')
print(f"   {old_version} -> {version()}: ma'lumot saqlandi")
print('HAMMASI ÖTDI')
