"""
Harf darslari audiosi: `src/content/a0/letters/audio.ts` reyestridagi yetişmagan
fayllarni Kokoro-82M (Apache 2.0) bilan yaratadi. GitHub'dagi «Harf audiosi»
(`.github/workflows/letter-audio.yml`) işga tuşiradi.

  python scripts/letter_audio.py reyestr.json     yaratiş va tekşiriş
  python scripts/letter_audio.py --test           faqat IPA jadvalini tekşiriş

Matn emas, reyestrdagi `ipa` öqiladi: «A» artikl bölib ketmaydi. Har yozuv bir
neça tezlikda yaratiladi, alohida nutq tanuvçi model (wav2vec2, espeak fonemalari)
eşitib, IPA ga eng yaqinini tanlaydi. Jadval logga çiqadi: «ESHITILDI» satrlari.
Bu avtomatik tekşiruv, ona tilida sözlaşuvçi körigining örnini bosmaydi.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RATE = 24000
VOICE = 'af_heart'
SPEEDS = (0.7, 0.8, 0.9, 1.0)
VOWELS = 'AIOQWYiuæɑɔəɚɛɜɪʊʌᵊ'
# Reyestr IPA si -> Kokoro belgilari (amerikança): diftonglar bitta katta harf, uzunlik belgisi yöq
TO_KOKORO = (('eɪ', 'A'), ('aɪ', 'I'), ('oʊ', 'O'), ('aʊ', 'W'), ('ɔɪ', 'Y'), ('tʃ', 'ʧ'), ('dʒ', 'ʤ'), ('ɚ', 'əɹ'), ('əl', 'ᵊl'), ('ː', ''), ('r', 'ɹ'))


def to_kokoro(ipa, kind):
    words = []
    for w in ipa.split():
        for a, b in TO_KOKORO:
            w = w.replace(a, b)
        if 'ˈ' not in w and w not in ('æz', 'ɪn'):
            w = 'ˈ' + w
        # Kokoroda urğu böğin emas, unli oldida turadi
        words.append(re.sub(rf'([ˈˌ])([^{VOWELS}]*)([{VOWELS}])', r'\2\1\3', w))
    if kind == 'sound' and not re.search(f'[{VOWELS}]', words[0]):
        return words[0].replace('ˈ', '') + 'ə'  # yakka undoş: /p/ -> «pə»
    if kind == 'phrase':
        words[0] += ','  # «A, as in apple.»
    return ' '.join(words) + '.'


def heard_form(ipa):
    """Soliştiriş uçun: urğu, uzunlik va yozuv farqlari olib taşlanadi."""
    for a, b in (('ɚ', 'ɹ'), ('əɹ', 'ɹ'), ('ɜː', 'ɹ'), ('r', 'ɹ'), ('ɾ', 't'), ('ɐ', 'ʌ'), ('ᵻ', 'ɪ'), ('ɔ', 'ɑ'), ('g', 'ɡ'), ('əl', 'l')):
        ipa = ipa.replace(a, b)
    return re.sub(r'[ˈˌː\s.,|]', '', ipa)


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (x != y))
    return row[-1]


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


def main(registry):
    todo = [a for a in json.loads(Path(registry).read_text()) if not (ROOT / 'public' / a['src']).exists()]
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
    pack = torch.load(hf_hub_download(repo, f'voices/{VOICE}.pt'), weights_only=True)
    ear_repo = 'facebook/wav2vec2-lv-60-espeak-cv-ft'
    ear = AutoModelForCTC.from_pretrained(ear_repo).eval()
    features = AutoFeatureExtractor.from_pretrained(ear_repo)
    vocab = {i: t for t, i in json.loads(Path(hf_hub_download(ear_repo, 'vocab.json')).read_text()).items()}

    def hear(x):
        x16 = AF.resample(torch.tensor(x, dtype=torch.float32), RATE, 16000)
        pad = torch.zeros(4000)
        inputs = features(torch.cat([pad, x16, pad]).numpy(), sampling_rate=16000, return_tensors='pt')
        with torch.no_grad():
            ids = ear(**inputs).logits[0].argmax(-1).tolist()
        out = [vocab[i] for n, i in enumerate(ids) if n == 0 or i != ids[n - 1]]
        return ''.join(t for t in out if not t.startswith('<') and t != '|')

    for a in todo:
        ps = to_kokoro(a['ipa'], a['kind'])
        unknown = [c for c in ps if c not in model.vocab]
        if unknown:
            raise SystemExit(f"XATO: {a['id']}: Kokoro bilmaydigan belgi {unknown}")
        want = heard_form(a['ipa'])
        tries = []
        for speed in SPEEDS:
            with torch.no_grad():
                x = finish(model(ps, pack[len(ps) - 1], speed).numpy())
            got = hear(x)
            tries.append((distance(heard_form(got), want), speed, got, x))
        far, speed, got, x = min(tries, key=lambda t: t[0])
        path = ROOT / 'public' / a['src']
        sf.write(path, x, RATE, subtype='PCM_16')
        others = ' '.join(f'{t[1]}:{t[2]}' for t in tries)
        print(f"ESHITILDI {'mos ' if far == 0 else f'farq{far}'} {a['id']} {a['transcript']} /{a['ipa']}/ [{ps}] tezlik {speed} {len(x) / RATE:.2f}s | {others}", flush=True)


def test():
    cases = {('eɪ', 'letter-name'): 'ˈA.', ('ˈæpəl', 'word'): 'ˈæpᵊl.', ('ˈteɪbəl', 'word'): 'tˈAbᵊl.', ('p', 'sound'): 'pə', ('ʌmˈbrɛlə', 'word'): 'ʌmbɹˈɛlə.',
             ('juː', 'letter-name'): 'jˈu.', ('ˈæktɚ', 'word'): 'ˈæktəɹ.', ('kəmˈpjuːtɚ', 'word'): 'kəmpjˈutəɹ.', ('eɪ æz ɪn ˈæpəl', 'phrase'): 'ˈA, æz ɪn ˈæpᵊl.'}
    for (ipa, kind), want in cases.items():
        assert to_kokoro(ipa, kind) == want, (ipa, to_kokoro(ipa, kind), want)
    assert heard_form('ˈæktɚ') == heard_form('æktɚ') and distance('abc', 'axc') == 1


if __name__ == '__main__':
    test()
    if sys.argv[1] != '--test':
        main(sys.argv[1])
