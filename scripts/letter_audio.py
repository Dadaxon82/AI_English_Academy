"""
Harf darslari audiosi: `src/content/a0/letters/audio.ts` reyestridagi yetişmagan
fayllarni Kokoro-82M (Apache 2.0) bilan yaratadi. GitHub'dagi «Harf audiosi»
(`.github/workflows/letter-audio.yml`) işga tuşiradi.

  python scripts/letter_audio.py reyestr.json     yaratiş va tekşiriş
  python scripts/letter_audio.py --test           faqat IPA jadvalini tekşiriş

Matn emas, reyestrdagi `ipa` öqiladi: «A» artikl bölib ketmaydi. Yakka aytilgan
qisqa tovuş oldiga Kokoro begona undoş qöşib yuboradi, şuning uçun yozuv uç marta
takrorlangan gapdan ham kesib olinadi. Alohida nutq tanuvçi model (wav2vec2, espeak
fonemalari) har variantga «kutilgan fonemalar şu yozuvda bormi» deb baho beradi
(0 — aynan şu), eng yaxşisi tanlanadi. Yakka tovuş (/æ/, /p/) tasdiqlangan böğindan
kesiladi. Jadval logga çiqadi: «ESHITILDI» satrlari.
Bu avtomatik tekşiruv, ona tilida sözlaşuvçi körigining örnini bosmaydi.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RATE = 24000
VOICE = 'af_bella'  # A1 suhbatlarida ikkinçi ovoz reyestrdagi `source` da;  62 yozuvda af_heart bilan soliştirildi: fonema farqi 0.87, af_heart niki 0.97
SPEEDS = (0.8, 0.9, 1.0, 1.1)
# Yakka tovuş şu sözlardan kesiladi (Kokoro belgilarida)
SOUND_WORDS = {
    'æ': ('ˈæpᵊl', 'ˈæktəɹ', 'ˈækʃən', 'ˈædəm'),
    'ɛ': ('ˈɛɡ', 'ˈɛɡzɪt', 'ˈɛdɪt', 'ˈɛkO'),
    'ɪ': ('sˈɪks',),  # söz boşidagi «it» /eːt/ bölib eşitildi, «six» esa aniq
    'ɑ': ('ˈɑktəpəs', 'ˈɑpɹə', 'ˈɑpʃən', 'ˈɑktəɡɑn'),
    'ʌ': ('ˈʌp', 'ˈʌpəɹ', 'ˈʌɡli', 'ˈʌðəɹ'),
    'p': ('ˈʌp', 'mˈæp', 'kˈʌp', 'tˈɑp', 'stˈɑp'),
}
SHORT = ('æ', 'ɛ', 'ɪ', 'ɑː', 'ʌ')
HOP = 600  # pred_dur dagi bitta qadam, 24 kHz da
VOWELS = 'AIOQWYiuæɑɔəɚɛɜɪʊʌᵊ'
# Reyestr IPA si -> Kokoro belgilari (amerikança): diftonglar bitta katta harf, uzunlik belgisi yöq
TO_KOKORO = (('eɪ', 'A'), ('aɪ', 'I'), ('oʊ', 'O'), ('aʊ', 'W'), ('ɔɪ', 'Y'), ('tʃ', 'ʧ'), ('dʒ', 'ʤ'), ('ɚ', 'əɹ'), ('əl', 'ᵊl'), ('ː', ''), ('r', 'ɹ'))

FROM_KOKORO = str.maketrans({'A': 'eɪ', 'O': 'oʊ', 'ᵊ': 'ə', 'ʧ': 'tʃ', 'i': 'iː', 'u': 'uː'})


def to_kokoro(ipa, kind, question=False):
    words = []
    for w in ipa.split():
        for a, b in TO_KOKORO:
            w = w.replace(a, b)
        if kind != 'sentence' and 'ˈ' not in w and w not in ('æz', 'ɪn'):
            w = 'ˈ' + w
        # Kokoroda urğu böğin emas, unli oldida turadi
        words.append(re.sub(rf'([ˈˌ])([^{VOWELS}]*)([{VOWELS}])', r'\2\1\3', w))
    if kind == 'phrase':
        words[0] += ','  # «A, as in apple.»
    return ' '.join(words) + ('?' if question else '.')


def ear_tokens(ipa, vocab):
    """Reyestr IPA si -> tanuvçi modelning belgilari (eng uzun moslik)."""
    ipa = re.sub(r'[ˈˌ\s.,?]', '', ipa).replace('ɜr', 'ɜː').replace('r', 'ɹ').replace('ɑ', 'ɑː').replace('g', 'ɡ')
    out = []
    while ipa:
        n = next((n for n in (3, 2, 1) if ipa[:n] in vocab and ipa[n:n + 1] != 'ː'), None)
        if n is None:
            raise SystemExit(f'XATO: tanuvçi model bilmaydigan belgi: {ipa}')
        out.append(ipa[:n])
        ipa = ipa[n:]
    return out


def rivals(tokens):
    """Bir böğinli sözning unlisi boşqa qisqa unliga almaşgan körinişlari: pan uçun pɛn, pɪn, pɑːn, pʌn."""
    at = [i for i, t in enumerate(tokens) if t in SHORT]
    if len(at) != 1:
        return []
    return [[*tokens[:at[0]], v, *tokens[at[0] + 1:]] for v in SHORT if v != tokens[at[0]]]


def finish(x):
    """Çetidagi jimlik kesiladi, balandlik -3 dB, boşida 60 ms va oxirida 120 ms jimlik."""
    import numpy as np

    peak = np.abs(x).max()
    if peak < 0.01:
        raise SystemExit('XATO: jim yozuv')
    loud = np.flatnonzero(np.abs(x) > peak * 0.02)
    x = x[loud[0]:loud[-1] + 1] / peak * 0.707
    fade = min(120, len(x) // 4)
    ramp = np.linspace(0, 1, fade)
    x[:fade] *= ramp
    x[-fade:] *= ramp[::-1]
    return np.concatenate([np.zeros(int(RATE * 0.06)), x, np.zeros(int(RATE * 0.12))])


def loudness(x):
    """Har 10 ms uçun balandlik, dB."""
    import numpy as np

    n = RATE // 100
    return np.array([20 * np.log10(np.sqrt(np.mean(x[i:i + n] ** 2)) + 1e-6) for i in range(0, len(x) - n, n)])


def until_drop(x, db):
    """Unlining eng baland joyidan keyin ovoz `db` ga pasayguniça: keyingi undoş kesiladi."""
    level = loudness(x)
    top = int(level[:20].argmax())
    low = next((i for i in range(top, len(level)) if level[i] < level[top] - db), len(level))
    return x[:low * RATE // 100]


def vowel_part(x, db=12):
    """Jarangsiz undoşlar orasidagi unli (six): 1 kHz dan past quvvat böyiça ajratiladi."""
    import numpy as np

    spec = np.fft.rfft(x)
    spec[1000 * len(x) // RATE:] = 0
    level = loudness(np.fft.irfft(spec, len(x)))
    first = last = int(level.argmax())
    while first > 0 and level[first - 1] > level.max() - db:
        first -= 1
    while last + 1 < len(level) and level[last + 1] > level.max() - db:
        last += 1
    return x[first * RATE // 100:(last + 1) * RATE // 100]


def last_release(x):
    """Söz oxiridagi portlovçi undoş (up, map): unlidan keyingi jimlikdan söng qolgan qism."""
    level = loudness(x)
    start = int(level.argmax())
    while level[start] > level.max() - 15:
        start += 1
    closed = start + int(level[start:-4].argmin())
    return x[closed * RATE // 100:]


def stretch(x, seconds):
    """Qisqa unlini balandligini özgartirmay çöziş (ffmpeg atempo), köpi bilan ikki barobar."""
    import subprocess
    import numpy as np

    tempo = max(0.5, len(x) / RATE / seconds)
    if tempo >= 1:
        return x
    raw = ['-f', 'f32le', '-ar', str(RATE), '-ac', '1']
    done = subprocess.run(['ffmpeg', '-v', 'error', *raw, '-i', '-', '-af', f'atempo={tempo}', *raw, '-'], input=x.astype('<f4').tobytes(), capture_output=True, check=True)
    return np.frombuffer(done.stdout, '<f4').astype(float)


def spell(a, names):
    """«A, L, I»: tekşirilgan harf nomlari orasiga 0,25 s jimlik qöyib ulanadi, model kerak emas."""
    import numpy as np
    import soundfile as sf

    gap = np.zeros(int(RATE * 0.07))  # har yozuv çetida yana 0,18 s jimlik bor
    parts = [y for l in a['transcript'].split(', ') for y in (sf.read(ROOT / 'public' / names[l])[0], gap)]
    sf.write(ROOT / 'public' / a['src'], np.concatenate(parts[:-1]), RATE, subtype='PCM_16')


def main(registry):
    everything = json.loads(Path(registry).read_text())
    missing = [a for a in everything if not (ROOT / 'public' / a['src']).exists()]
    todo = [a for a in missing if a['kind'] != 'spelling']
    make(todo)
    names = {a['transcript']: a['src'] for a in everything if a['kind'] == 'letter-name'}
    for a in missing:
        if a['kind'] == 'spelling':
            spell(a, names)
            print('Ulandi:', a['id'], a['transcript'])


def make(todo):
    if not todo:
        return print('Hamma yozuv bor.')

    import soundfile as sf
    import torch
    import torchaudio.functional as AF
    from huggingface_hub import HfApi, hf_hub_download
    from kokoro import KModel
    from transformers import AutoModelForCTC, AutoFeatureExtractor

    repo = 'hexgrad/Kokoro-82M'
    print('Model:', repo, HfApi().model_info(repo).sha)
    model = KModel(repo_id=repo).eval()
    voice_of = {a['id']: re.search(r'ovoz: (\w+)', a['source'])[1] for a in todo}
    packs = {v: torch.load(hf_hub_download(repo, f'voices/{v}.pt'), weights_only=True) for v in {VOICE, *voice_of.values()}}
    pack = packs[VOICE]
    ear_repo = 'facebook/wav2vec2-lv-60-espeak-cv-ft'
    ear = AutoModelForCTC.from_pretrained(ear_repo).eval()
    features = AutoFeatureExtractor.from_pretrained(ear_repo)
    vocab = json.loads(Path(hf_hub_download(ear_repo, 'vocab.json')).read_text())
    names = {i: t for t, i in vocab.items()}
    blank = ear.config.pad_token_id

    def listen(x):
        x16 = AF.resample(torch.tensor(x, dtype=torch.float32), RATE, 16000)
        pad = torch.zeros(4000)
        inputs = features(torch.cat([pad, x16, pad]).numpy(), sampling_rate=16000, return_tensors='pt')
        with torch.no_grad():
            logp = ear(**inputs).logits[0].log_softmax(-1)
        ids = logp.argmax(-1).tolist()
        heard = [names[i] for n, i in enumerate(ids) if n == 0 or i != ids[n - 1]]
        return logp, ''.join(t for t in heard if not t.startswith('<') and t != '|')

    def score(logp, tokens):
        """Kutilgan qator model eşitgan eng ehtimolli qatordan qança uzoq (har fonemaga)."""
        ids = torch.tensor([[vocab[t] for t in tokens]])
        loss = torch.nn.functional.ctc_loss(logp[:, None], ids, (len(logp),), (len(tokens),), blank=blank, reduction='sum')
        return (loss.item() + logp.max(-1).values.sum().item()) / len(tokens)

    def say(text, speed):
        """Yozuv va i-belgi boşlanadigan namuna raqami."""
        with torch.no_grad():
            out = model(text, pack[len(text) - 1], speed, return_output=True)
        return out.audio.numpy(), lambda i: int(out.pred_dur[:i + 1].sum()) * HOP

    def last_of_three(ps, speed):
        x, at = say(f'{ps}, {ps}, {ps}.', speed)
        start = 2 * len(ps) + 4
        return x, at, start

    def variants(a, ps, want):
        """(usul, yozuv, tekşiriladigan yozuv, unda kutilgan fonemalar)."""
        for speed in SPEEDS:
            x = finish(say(ps, speed)[0])
            yield f'yakka {speed}', x, x, want
            if a['kind'] in ('phrase', 'sentence'):
                continue
            x, at, start = last_of_three(ps[:-1], speed)
            x = finish(x[at(start):])
            yield f'uçlik {speed}', x, x, want
            if a['kind'] == 'word':
                # Söz boşidagi kuçsiz f, v, p yakka aytilganda yöqolib qoladi: qisqa gapning pauzadan keyingi qismi
                for lead in ('ɪt ɪz, ', 'ðɪs ɪz ə nˈu wˈɜɹd, ', 'nˈO, ɪt ɪz, ', 'ðə wˈɜɹd ɪz, '):
                    x, at = say(lead + ps, speed)
                    x = finish(x[at(len(lead) - 1):])
                    yield f'gapdan {speed}', x, x, want
            if a['kind'] == 'letter-name':
                x, at = say(f'{ps[:-1]}, æz ɪn ˈæpᵊl.', speed)
                cut = until_drop(x[:at(len(ps) - 1) + 3 * HOP], 25)
                yield f'iboradan {speed}', finish(cut), finish(x), want + ear_tokens('æzɪnæpəl', vocab)

    def sound(a):
        """Yakka qisqa tovuşni tanuvçi model ham baholay olmaydi: haqiqiy söz tekşiriladi, tovuş undan kesiladi."""
        vowel = a['ipa'] != 'p'
        tries = []
        for word in SOUND_WORDS[a['ipa']]:
            for speed in SPEEDS:
                for whole in (say(f'{word}.', speed)[0], (lambda t: t[0][t[1](t[2]):])(last_of_three(word, speed))):
                    whole = finish(whole)
                    logp, got = listen(whole)
                    bad = score(logp, ear_tokens(word.translate(FROM_KOKORO), vocab))
                    body = whole[int(RATE * 0.06):-int(RATE * 0.12)]
                    x = last_release(body) if not vowel else until_drop(body, 12) if word[0] == 'ˈ' else vowel_part(body)
                    if len(x) < RATE * 0.07:
                        continue
                    tries.append((bad, f'{word} dan {speed}', got, x))
        tries.sort(key=lambda t: t[0])
        for t in tries[1:4]:
            print('  keyingi:', f'{t[0]:.2f}', t[1], t[2])
        far, how, got, x = tries[0]
        return far, how, got, finish(stretch(x, 0.22) if vowel else x)

    wants = {a['id']: ear_tokens(a['ipa'], vocab) for a in todo}
    for a in todo:
        pack = packs[voice_of[a['id']]]
        if a['kind'] == 'sound':
            bad, how, got, x = sound(a)
            sf.write(ROOT / 'public' / a['src'], x, RATE)
            print(f"ESHITILDI {bad:5.2f} {a['id']} /{a['ipa']}/ söz eşitildi: {got} ({how}, {len(x) / RATE:.2f}s)", flush=True)
            continue
        ps = to_kokoro(a['ipa'], a['kind'], a['transcript'].endswith('?'))
        unknown = [c for c in ps if c not in model.vocab]
        if unknown:
            raise SystemExit(f"XATO: {a['id']}: Kokoro bilmaydigan belgi {unknown}")
        tries = []
        for how, x, whole, tokens in variants(a, ps, wants[a['id']]):
            logp, got = listen(whole)
            bad = score(logp, tokens)
            # Unlisi boşqa sözdan qança uzoq: manfiy bölsa, model aynan şu unlini eşitgan
            margin = bad - min((score(logp, o) for o in rivals(tokens)), default=bad) if a['kind'] == 'word' else 0
            tries.append((bad, margin, how, got, x))
        bad, margin, how, got, x = min(tries, key=lambda t: t[0] + 2 * t[1])
        sf.write(ROOT / 'public' / a['src'], x, RATE)
        print(f"ESHITILDI {bad:5.2f} {a['id']} {a['transcript']} /{a['ipa']}/ unli {margin:+.2f} eşitildi: {got} ({how}, {len(x) / RATE:.2f}s)", flush=True)


def test():
    cases = {('eɪ', 'letter-name'): 'ˈA.', ('ˈæpəl', 'word'): 'ˈæpᵊl.', ('ˈteɪbəl', 'word'): 'tˈAbᵊl.', ('ʌmˈbrɛlə', 'word'): 'ʌmbɹˈɛlə.',
             ('juː', 'letter-name'): 'jˈu.', ('ˈæktɚ', 'word'): 'ˈæktəɹ.', ('kəmˈpjuːtɚ', 'word'): 'kəmpjˈutəɹ.', ('eɪ æz ɪn ˈæpəl', 'phrase'): 'ˈA, æz ɪn ˈæpᵊl.'}
    for (ipa, kind), want in cases.items():
        assert to_kokoro(ipa, kind) == want, (ipa, to_kokoro(ipa, kind), want)
    assert to_kokoro('ðə ˈtiː ɪz ˈtɛn', 'sentence', True) == 'ðə tˈi ɪz tˈɛn?'
    assert to_kokoro('aɪm ə ˈnɜrs', 'sentence') == 'Im ə nˈɜɹs.' and ear_tokens('ˈnɜrs', {*'ns', 'ɜː'}) == ['n', 'ɜː', 's']
    assert ear_tokens('ʌmˈbrɛlə', {*'ʌmbɹɛlə'}) == [*'ʌmbɹɛlə'] and ear_tokens('ˈɑn', {'ɑː', 'n'}) == ['ɑː', 'n'] and ear_tokens('juː', {'ju', 'j', 'uː'}) == ['j', 'uː']
    assert rivals(['p', 'æ', 'n'])[0] == ['p', 'ɛ', 'n'] and len(rivals(['p', 'æ', 'n'])) == 4 and rivals(['æ', 'p', 'ɪ']) == []


if __name__ == '__main__':
    test()
    if sys.argv[1] != '--test':
        main(sys.argv[1])
