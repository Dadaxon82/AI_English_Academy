"""
Android emulyatorida örnatiş sinovi (`.github/workflows/android-emulator.yml`).

  python3 mobile/scripts/emulator_test.py <papka>

Papkada: live.apk (saytdagi doimiy manzildan), old.apk (1.3.0, eski kalit),
base.apk va next.apk (şu kod, bir xil vaqtinça kalit, next versionCode kattaroq).
Tekşiriladi:
  1. live.apk Android'ning öz örnatiş oynasi orqali, «Install» bosilib örnatiladi;
  2. ilova oçiladi, mehmon röyxatdan ötadi, asosiy ekranlar oçiladi, qulamaydi;
  3. eski kalitli 1.3.0 ustiga live.apk örnatilMAYDI (saytdagi ogohlantiriş rost);
  4. base (şu kod): bandlar, bitta dars boşidan oxirigaça, kun testi, tungi körinişda ham;
  5. base -> next yangilanişida saqlangan ma'lumot bayt-ma-bayt qoladi; oxirida monkey.
Şu koddagi ekran rasmlari logga ham yoziladi: «SHOT nom» bilan «ENDSHOT» orasida base64 webp.
Ovoz sifati, mikrofon va hisob bilan sinxronlaş bu yerda sinalmaydi.
"""
import base64
import datetime
import io
import json
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

from PIL import Image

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
            ns = [n.attrib for n in ET.fromstring(raw).iter('node')]
        except ET.ParseError:
            time.sleep(1)
            continue
        # Sekin emulyatorda tizimning özi qotsa «Wait» bosiladi; bizning ilova qotsa sinov yiqilsin
        if any(n['text'] in ("Pixel Launcher isn't responding", "System UI isn't responding") for n in ns):
            x1, y1, x2, y2 = map(int, re.findall(r'\d+', next(n['bounds'] for n in ns if n['text'] == 'Wait')))
            adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2))
            time.sleep(3)
            continue
        return ns
    sys.exit('XATO: ekran tuzilişi öqilmadi')


def shot(name):
    SHOTS.mkdir(exist_ok=True)
    png = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True, timeout=60).stdout
    (SHOTS / f'{name}.png').write_bytes(png)
    return png


def logshot(name):
    """Rasm logga ham çiqadi: artefakt yuklab olinmaydigan joydan ham körinadi."""
    img = Image.open(io.BytesIO(shot(name))).convert('RGB')
    img.thumbnail((480, 1100))
    out = io.BytesIO()
    img.save(out, 'WEBP', quality=60)
    raw = base64.b64encode(out.getvalue()).decode()
    print(f'SHOT {name}')
    for i in range(0, len(raw), 4000):
        print(raw[i:i + 4000])
    print('ENDSHOT', flush=True)


def find(text, timeout=20, scroll=False, part=False, last=False):
    """Matni aynan şunday (`part` bölsa içida bor) elementning markazi; topilmasa sinov yiqiladi."""
    end = time.time() + timeout
    while time.time() < end:
        ns = nodes()
        for n in reversed(ns) if last else ns:  # panel daraxt oxirida: ekrandagi bir xil sözdan oldin topilsin
            have = (n['text'].lower(), n['content-desc'].lower())
            if any(text.lower() in h for h in have) if part else text.lower() in have:
                x1, y1, x2, y2 = map(int, re.findall(r'\d+', n['bounds']))
                if x2 > x1 and y2 > y1:
                    return (x1 + x2) // 2, (y1 + y2) // 2
        if scroll:
            adb('shell', 'input', 'swipe', '500', '1300', '500', '700', '400')
        time.sleep(0.5)
    logshot('xato')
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
    home()
    alive('röyxatdan ötiş')


def is_home():
    """1.6.0 gaça panelda «Progress», keyin «Liga» bor."""
    names = {v for n in nodes() for v in (n['text'], n['content-desc'])}  # tanlanmagan band nomi faqat tavsifda
    return S['nav_league'] in names or {S['nav_progress'], S['nav_vocab']} <= names


def home(timeout=20):
    end = time.time() + timeout
    while time.time() < end:
        if is_home():
            return
        time.sleep(0.5)
    logshot('xato')
    sys.exit(f'XATO: boş sahifa oçilmadi. Bor: {[n["text"] for n in nodes() if n["text"]]}')


def back():
    for _ in range(4):  # klaviatura oçiq bölsa, birinçi «orqaga» faqat uni yopadi
        adb('shell', 'input', 'keyevent', 'BACK')
        time.sleep(1)
        if is_home():
            return
    home()


def rows(names, prefix, log=False):
    for i, row in enumerate(names):
        tap(S[row], scroll=True, timeout=60)
        time.sleep(1.5)
        (logshot if log else shot)(f'{prefix}-{i}-{row}')
        alive(S[row])
        back()
        for _ in range(3):
            # Sahifa sarlavhasidan boşlanadi: 700 da «5 daqiqa» tugmasi bor, sekin emulyatorda qisqa surişni bosiş deb oladi
            adb('shell', 'input', 'swipe', '500', '430', '500', '1430', '300')


def walk_old():
    """1.6.0 gaça bölgan körinişning ekranlari."""
    for i, tab in enumerate(['nav_path', 'nav_vocab', 'nav_progress', 'nav_settings', 'nav_dashboard']):
        tap(S[tab])
        time.sleep(1)
        shot(f'5-{i}-{tab}')
        alive(S[tab])
    rows(['quick_dash_start', 'dlg_dash_title', 'com_title', 'conv_title', 'pron_title'], '6')


TABS = ['nav_path', 'nav_practice', 'nav_vocab', 'nav_league', 'nav_profile']


def tabs(prefix):
    for i, tab in enumerate(TABS):
        tap(S[tab], last=True)
        time.sleep(1.5)
        logshot(f'{prefix}-{i}-{tab}')
        alive(S[tab])


def lesson():
    """Birinçi qadam (luğat savollari) oxirigaça: bitta ataylab xato, qolgani töğri."""
    content = json.loads((RES.parents[1] / 'assets/content/a1.json').read_text())
    words = {v['word']: v['translationUz'] for v in content['vocab']}
    tap(S['nav_path'], last=True)
    tap(S['path_chain_state_current'], part=True)
    time.sleep(1)
    logshot('dars-0-panel')
    tap(S['path_node_start'], last=True)
    for q in range(40):
        time.sleep(1)
        ns = nodes()
        if any(n['text'] == S['ex_done_title'] for n in ns):
            break
        options = [n for n in ns if n['class'].endswith('RadioButton')]
        if not options:
            logshot('xato')
            sys.exit(f'XATO: variant yöq: {[n["text"] for n in ns if n["text"]]}')
        right = next((t for w, t in words.items() if any(f'“{w}”' in n['text'] for n in ns)), '')
        hit = [n for n in options if n['text'] == right]
        pick = next(n for n in options if n not in hit) if q == 1 or not hit else hit[0]
        x1, y1, x2, y2 = map(int, re.findall(r'\d+', pick['bounds']))
        adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2))
        if q == 0:
            logshot('dars-1-savol')
        tap(S['ex_check'])
        if q < 2:
            logshot(f'dars-2-natija-{q}')
        ns = nodes()
        tap(S['ex_finish'] if any(n['text'].lower() == S['ex_finish'].lower() for n in ns) else S['next'])
        alive('dars')
    time.sleep(1)
    logshot('dars-3-yakun')
    find(S['ex_done_title'])
    tap(S['next'])
    find(S['ex_streak_days'])  # birinçi dars zanjirni 1 ga uzaytiradi
    logshot('dars-3-zanjir')
    tap(S['next'])
    home()
    logshot('dars-4-yolga-qaytish')


def test_kinds():
    """Kun testi: har maşq turining körinişi (javobsiz, «ötkazib yuboriş» bilan)."""
    tap(S['nav_path'], last=True)
    tap(S['path_chain_test'], scroll=True, part=True, timeout=60)
    time.sleep(1)
    logshot('test-panel')
    tap(S['path_node_start'], last=True)
    for q in range(12):
        time.sleep(1)
        logshot(f'test-{q:02}')
        alive('kun testi')
        if not any(n['text'].lower() == S['ex_skip'].lower() for n in nodes()):
            break
        if any(n['text'] == 'Gulnoza' for n in nodes()):  # gap tuziş: tanlangan söz yuqoriga çiqadi, örni böş qoladi
            tap('Gulnoza')
            logshot('test-gap')
        tap(S['ex_skip'])
    adb('shell', 'input', 'keyevent', 'BACK')
    home()


def tap_node(ok):
    x1, y1, x2, y2 = map(int, re.findall(r'\d+', next(n['bounds'] for n in nodes() if ok(n))))
    adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2))
    time.sleep(1)


def letter_question():
    """Harf darsi: yozuv oxirigaça tinglanmasa ham tanlangan javob tekşiriladi."""
    a = json.loads((RES.parents[1] / 'assets/content/letters.json').read_text())['lessons'][0]
    tap_node(lambda n: n['resource-id'].endswith(':id/hudLevel'))
    tap(a['titleUz'], scroll=True, timeout=60)
    for _ in a['book']:
        tap(S['letters_next'], scroll=True)
    items = [s['item'] for s in a['practice'][:2]]
    for q, item in enumerate(items):
        find(item['promptUz'])
        if item.get('audioId'):
            tap(S['letters_listen'])
        find(S['letters_pick_first'], scroll=True)
        logshot(f'harf-{q}-savol')
        key = next(o['text'] for o in item['options'] if o['id'] == item['answerId'])
        tap_node(lambda n: n['class'].endswith('RadioButton') and n['text'] == key)
        tap(S['ex_check'], scroll=True)
        find(S['ex_correct'])
        logshot(f'harf-{q}-natija')
        tap(S['letters_next'], scroll=True)
    alive('harf darsi')
    back()


def walk_new():
    logshot('0-yol')
    lesson()
    letter_question()
    tabs('1')
    tap(S['nav_practice'], last=True)
    rows(['quick_dash_start', 'errlog_title', 'conv_title', 'pron_title', 'dlg_dash_title', 'skill_speaking', 'skill_listening',
          'skill_reading', 'skill_writing', 'skill_grammar', 'mock_title', 'com_title'], '2', log=True)
    tap(S['nav_profile'], last=True)
    rows(['today_title', 'nav_settings'], '3', log=True)
    test_kinds()
    adb('shell', 'cmd', 'uimode', 'night', 'yes')
    time.sleep(3)
    home()
    tabs('4-tungi')
    tap(S['nav_path'], last=True)
    tap(S['path_chain_state_current'], part=True)
    tap(S['path_node_start'], last=True)
    time.sleep(1.5)
    logshot('4-tungi-qadam')
    adb('shell', 'input', 'keyevent', 'BACK')
    home()
    adb('shell', 'cmd', 'uimode', 'night', 'no')
    time.sleep(3)
    alive('tungi köriniş')


def monkey():
    print('   tasodifiy 2000 ta harakat (monkey)')
    out = adb('shell', 'monkey', '-p', PKG, '-s', '42', '--throttle', '40', '--pct-syskeys', '0', '2000')
    if 'Events injected: 2000' not in out:
        sys.exit(f'XATO: monkey tugamadi:\n{out[-3000:]}')
    if PKG in adb('logcat', '-d', '-b', 'crash'):
        sys.exit('XATO: monkey paytida ilova quladi:\n' + adb('logcat', '-d', '-b', 'crash'))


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
    for _ in range(4):  # röyxat yangilanayotganda bosiş yöqoladi
        tap('app-release.apk', timeout=60)
        time.sleep(5)
        if not any(n['text'] == 'Files in Downloads' for n in nodes()):
            break
    # Files ilovasiga «noma'lum ilovalarni örnatiş» ruxsati hali berilmagan — Android özi söraydi
    tap('Settings', timeout=40)
    for _ in range(3):  # oyna endi çiqayotganda bosiş yöqoladi
        time.sleep(3)
        if not any(n['text'] == 'Settings' for n in nodes()):
            break
        tap('Settings')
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
if any(n['text'] == S['nav_league'] for n in nodes()):
    tabs('5')
else:
    walk_old()
monkey()
adb('uninstall', PKG)

print('3) Eski kalitli 1.3.0 ustiga örnatiş rad etilişi')
adb('install', str(OUT / 'old.apk'))
out = adb('install', '-r', str(OUT / 'live.apk'), check=False)
if 'INSTALL_FAILED_UPDATE_INCOMPATIBLE' not in out:
    sys.exit(f'XATO: kutilgan rad etiş kelmadi: {out}')
adb('uninstall', PKG)

print('4) Şu kod: ekranlar, dars, tungi köriniş')
adb('install', str(OUT / 'base.apk'))
launch()
logshot('kirish')
onboard()
walk_new()

print("5) Yangilanişda ma'lumot saqlanişi")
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
home()  # röyxatdan ötiş qayta söralmaydi
shot('7-yangilangandan-keyin')
alive('yangilanişdan keyin')
print(f"   {old_version} -> {version()}: ma'lumot saqlandi")

print('6) Liga jadvali namunaviy yozuv bilan (haqiqiysi hisob bilan kirganda serverdan keladi)')
adb('shell', 'am', 'force-stop', PKG)
xml = saved()
uid = re.search(r'name="aea:data:([^"]+)"', xml)[1]
today = datetime.date.fromisoformat(adb('shell', 'date', '+%F').strip())
rows_ = [{'userId': uid if i == 2 else f'n{i}', 'name': f'Namuna {i}', 'xp': 400 - 60 * i} for i in range(6)]
league = {'weekStart': str(today - datetime.timedelta(days=today.weekday())), 'leagueId': 'silver', 'rank': 3, 'boardSize': 6,
          'at': int(time.time() * 1000), 'entries': rows_}
# Liga ixtiyoriy: jadval faqat öquvçi qöşilgandan keyin körinadi
if '&quot;leagueOptIn&quot;:false' not in xml:
    sys.exit('XATO: yangi öquvçida liga öçiq bölişi kerak edi')
xml = xml.replace('&quot;leagueOptIn&quot;:false', '&quot;leagueOptIn&quot;:true')
at = xml.index('&quot;game&quot;:{', xml.index('name="aea:data:')) + len('&quot;game&quot;:{')
(OUT / 'aea.xml').write_text(xml[:at] + '&quot;league&quot;:' + json.dumps(league).replace('"', '&quot;') + ',' + xml[at:])
adb('push', str(OUT / 'aea.xml'), '/data/local/tmp/aea.xml')
adb('shell', f'cat /data/local/tmp/aea.xml > /data/data/{PKG}/shared_prefs/aea.xml')
launch()
tap(S['auth_btn_guest'], scroll=True)
home()
tap(S['nav_league'], last=True)
find('Namuna 0')
logshot('liga-jadval')
adb('shell', 'cmd', 'uimode', 'night', 'yes')
time.sleep(3)
logshot('liga-jadval-tungi')
monkey()
print('HAMMASI ÖTDI')
