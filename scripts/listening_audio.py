"""
Tinglaş darslari yozuvlari: `src/content/` dagi suhbat matnlarini Kokoro-82M (Apache 2.0)
bilan öqiydi. GitHub'dagi «Tinglaş audiosi» (`.github/workflows/listening-audio.yml`) işga tuşiradi.

  python scripts/listening_audio.py reyestr.json   yetişmagan yozuvlarni yaratiş
  python scripts/listening_audio.py --test         model kerak bölmagan tekşiruv

Har sözlovçining öz ovozi bor. Har gapni alohida nutq tanuvçi model (Whisper) eşitadi,
matnga eng yaqin nusxa tanlanadi; farq logga çiqadi: «FARQ» satrlari. Gaplarning haqiqiy
vaqti `src/content/listening-times.json` ga yoziladi. Matni özgargan yozuvni qayta
yaratiş uçun .mp3 faylini öçiring.
Bu avtomatik tekşiruv, ona tilida sözlaşuvçi körigining örnini bosmaydi.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / 'public/audio'
TIMES = ROOT / 'src/content/listening-times.json'
RATE = 24000
GAP = 0.8
# Model sekinlaştirilsa ham daqiqasiga 200 sözdan oşadi, boşlovçiga bu tez. Modelning özi va ffmpeg birga sekinlaştiradi.
SPEED = {'A0': (0.72, 0.75), 'A1': (0.74, 0.8), 'A2': (0.8, 0.85)}
F1, F2, M1, M2 = 'af_bella', 'af_heart', 'am_michael', 'am_puck'
VOICES = {
    'Woman': F1, 'Nurse': F2, 'Kamila': F2, 'Teacher Nurina': F1, 'Madina': F2, 'Aziza': F1, 'Malika': F2, 'Mother': F1, 'Dilnoza': F1,
    'Man': M1, 'Seller': M1, 'Rustam': M1, 'Waiter': M1, 'Otabek': M2, 'Guard': M1, 'Samir': M2, 'Bekzod': M1, 'Sardor': M2, 'Farrukh': M1,
    'Sanjar': M2, 'Tourist': M2, 'Local': M1, 'Jasur': M1, 'Host': F1, 'Bobur': M1, 'Nodira': F1, 'Kamol': M2, 'Presenter': F1,
    'Dilshod': M2, 'Doctor': M1, 'Nigora': F2,
}
# Özbekça ismlar Kokoro belgilarida: modelning öz luğatida yöq
NAMES = {
    'Nurina': 'nʊɹˈinə', 'Samir': 'səmˈɪɹ', 'Bekzod': 'bˈɛkzOd', 'Madina': 'mədˈinə', 'Nilufar': 'nɪlufˈɑɹ', 'Sanjar': 'sɑnʤˈɑɹ',
    'Farrukh': 'fɑɹˈuk', 'Dilnoza': 'dɪlnˈOzə', 'Aziza': 'əzˈizə', 'Malika': 'məlˈikə', 'Sardor': 'sɑɹdˈɔɹ', 'Tashkent': 'tæʃkˈɛnt',
    'Boni': 'bˈOni', 'Rustam': 'ɹustˈɑm', 'Otabek': 'ˈOtəbɛk', 'Javlon': 'ʤɑvlˈɔn', 'Usmonov': 'usmˈɑnəf', 'Gulnora': 'ɡulnˈɔɹə',
    'Saidova': 'sɑˈidəvə', 'Anvar': 'ɑnvˈɑɹ', 'Dilbar': 'dɪlbˈɑɹ', 'Akmal': 'ɑkmˈɑl', 'Lola': 'lˈOlə',
    'Jasur': 'ʤɑsˈuɹ', 'Bobur': 'bˈObəɹ', 'Aliyev': 'ɑlˈijɛv', 'Böri': 'bˈʌɹi', 'Nodira': 'nOdˈiɹə', 'Kamol': 'kəmˈOl', 'Dilshod': 'dɪlʃˈOd',
    'Nigora': 'nɪɡˈOɹə', 'Khorezm': 'kɔɹˈɛzəm', 'Registan': 'ɹˈɛʤɪstɑn', 'Samarkand': 'sˈæməɹkænd', 'Fergana': 'fəɹɡˈɑnə',
    'Bukhara': 'bukˈɑɹə', 'Khiva': 'kˈivə', 'som': 'sˈOm',
    # «read» bu yerda ötgan zamon, [red] deb öqiladi
    'I read every': 'ˌI ɹˈɛd ˈɛvɹi',
}
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split()


def number(n):
    return ONES[n] if n < 20 else ' '.join([TENS[n // 10], *([ONES[n % 10]] if n % 10 else [])]) if n < 100 else str(n)


def spoken(text):
    """Model öqiydigan matn: harflab aytilgan söz ajratiladi, ismlarga talaffuz beriladi."""
    text = text.replace('’', "'")
    text = re.sub(r'\b[A-Z](?:-[A-Z])+\b', lambda m: ', '.join(m[0].split('-')), text)
    text = re.sub(r'\b(?:zero|one|two|three|four|five|six|seven|eight|nine)(?:-(?:zero|one|two|three|four|five|six|seven|eight|nine))+\b', lambda m: m[0].replace('-', ' '), text)
    return re.sub(r'\b(' + '|'.join(NAMES) + r')\b', lambda m: f'[{m[1]}](/{NAMES[m[1]]}/)', text)


def words(text):
    """Soliştiriş uçun: faqat sözlar, raqam söz bilan, ismlar hisobga olinmaydi (Whisper ularni har xil yozadi)."""
    text = re.sub(r'\b(' + '|'.join(NAMES) + r')\b', ' ', text.replace('’', "'"))
    text = text.lower().replace('favorite', 'favourite').replace('okay', 'ok').replace('mom', 'mum').replace("o'clock", 'oclock').replace(':00', ' oclock').replace(':30', ' thirty').replace(',000', ' thousand').replace('°', ' degrees').replace('-', ' ')
    return re.findall(r"[a-z']+|\d+", re.sub(r'\d+', lambda m: number(int(m[0])), text))


def distance(a, b):
    """Neçta söz farq qiladi (Levenşteyn)."""
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row = row, [i]
        for j, y in enumerate(b, 1):
            row.append(min(prev[j] + 1, row[-1] + 1, prev[j - 1] + (x != y)))
    return row[-1]


def main(registry):
    tasks = json.loads(Path(registry).read_text())
    times = json.loads(TIMES.read_text()) if TIMES.exists() else {}
    todo = [t for t in tasks if t['level'] in SPEED and not (AUDIO / f"{t['id']}.mp3").exists()]
    unknown = {s for t in todo for l in t['lines'] for s in l['who'] if s not in VOICES}
    if unknown:
        raise SystemExit(f'XATO: ovozi belgilanmagan sözlovçi: {sorted(unknown)}')
    if todo:
        import numpy as np
        from kokoro import KPipeline
        from transformers import pipeline

        kokoro = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M')
        ear = pipeline('automatic-speech-recognition', 'openai/whisper-small.en')

        def trim(x):
            loud = np.flatnonzero(np.abs(x) > np.abs(x).max() * 0.02)
            return x[loud[0]:loud[-1] + 1] / np.abs(x).max() * 0.7

        def say(text, voice, speed):
            return trim(np.concatenate([r.audio.numpy() for r in kokoro(spoken(text), voice=voice, speed=speed)]))

        def slow(x, tempo):
            raw = ['-f', 'f32le', '-ar', str(RATE), '-ac', '1']
            done = subprocess.run(['ffmpeg', '-v', 'error', *raw, '-i', '-', '-af', f'atempo={tempo}', *raw, '-'], input=x.astype('<f4').tobytes(), capture_output=True, check=True)
            return np.frombuffer(done.stdout, '<f4')

        def best(text, voice, speed, tempo):
            tries = []
            for s in (speed, speed - 0.06, speed + 0.06):
                x = slow(say(text, voice, s), tempo)
                heard = ear({'raw': np.interp(np.arange(0, len(x), 1.5), np.arange(len(x)), x).astype('float32'), 'sampling_rate': 16000})['text']
                tries.append((distance(words(text), words(heard)), s, heard, x))
                if tries[-1][0] == 0:
                    break
            far, s, heard, x = min(tries, key=lambda t: t[0])
            if far:
                print(f'  FARQ {far}: «{text}» eşitildi: «{heard.strip()}» (tezlik {s:.2f})', flush=True)
            return x

        for t in todo:
            at, parts, marks = 0.15, [np.zeros(int(RATE * 0.15))], []
            print(t['id'], flush=True)
            for line in t['lines']:
                takes = [best(line['text'], VOICES[w], *SPEED[t['level']]) for w in line['who']]
                x = np.zeros(max(map(len, takes)))
                for y in takes:
                    x[:len(y)] += y / len(takes)
                marks.append([round(at, 2), round(at + len(x) / RATE, 2)])
                parts += [x, np.zeros(int(RATE * GAP))]
                at += len(x) / RATE + int(RATE * GAP) / RATE
            raw = np.concatenate(parts).astype('<f4').tobytes()
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '48k', str(AUDIO / f"{t['id']}.mp3")], input=raw, check=True)
            times[t['id']] = marks
            pace = sum(len(l['text'].split()) for l in t['lines']) / sum(b - a for a, b in marks) * 60
            print(f"  TAYYOR {at:.1f} s, {len(marks)} gap, daqiqasiga {pace:.0f} söz", flush=True)
    done = [t for t in tasks if (AUDIO / f"{t['id']}.mp3").exists()]
    TIMES.write_text('{\n' + ',\n'.join(f'  "{t["id"]}": {json.dumps(times[t["id"]])}' for t in done) + '\n}\n')
    items = [{'id': t['id'], 'src': f"/audio/{t['id']}.mp3", 'title': t['title'], 'durationSec': times[t['id']][-1][1], 'license': t['license'],
              'attribution': t['attribution'], 'available': True} for t in done]
    (AUDIO / 'manifest.json').write_text(json.dumps({'items': items}, ensure_ascii=False, indent=2) + '\n')


def test():
    assert spoken('J-A-V. It’s Bekzod.') == "J, A, V. It's [Bekzod](/bˈɛkzOd/)."
    assert spoken('nine-four, zero-eight') == 'nine four, zero eight'
    assert words('I am 12, Samir. At 8:00') == words("I am twelve. At eight o’clock")
    assert words('38°, 40,000 som') == words('thirty-eight degrees, forty thousand')
    assert distance(['a', 'b', 'c'], ['a', 'c']) == 1 and distance([], ['a']) == 1


if __name__ == '__main__':
    test()
    if sys.argv[1] != '--test':
        main(sys.argv[1])
