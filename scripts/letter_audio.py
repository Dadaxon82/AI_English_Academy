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
(0 — aynan şu), eng yaxşisi va eng yaxşi ovoz tanlanadi. Unlilarda beş qisqa unli
ham soliştiriladi. Jadval logga çiqadi: «ESHITILDI» satrlari.
Bu avtomatik tekşiruv, ona tilida sözlaşuvçi körigining örnini bosmaydi.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RATE = 24000
VOICES = ('af_heart', 'af_bella')
SPEEDS = (0.8, 0.9, 1.0)
SHORT_VOWELS = ('æ', 'ɛ', 'ɪ', 'ɑː', 'ʌ')
HOP = 600  # pred_dur dagi bitta qadam, 24 kHz da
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


def ear_tokens(ipa, vocab):
    """Reyestr IPA si -> tanuvçi modelning belgilari (eng uzun moslik)."""
    ipa = re.sub(r'[ˈˌ\s.,]', '', ipa).replace('r', 'ɹ').replace('ɑ', 'ɑː').replace('g', 'ɡ')
    out = []
    while ipa:
        n = next((n for n in (3, 2, 1) if ipa[:n] in vocab and ipa[n:n + 1] != 'ː'), None)
        if n is None:
            raise SystemExit(f'XATO: tanuvçi model bilmaydigan belgi: {ipa}')
        out.append(ipa[:n])
        ipa = ipa[n:]
    return out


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
    packs = {v: torch.load(hf_hub_download(repo, f'voices/{v}.pt'), weights_only=True) for v in VOICES}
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

    def speak(ps, voice, speed, kind):
        """(usul, yozuv): yakka aytilgani, uç marta takrorning oxirgisi, yakka tovuş böğindan kesilgani."""
        if kind == 'sound':
            sound = ps.strip('.').replace('ə', '')  # «ˈæ» yoki «p»
            word = sound + ('t' if 'ˈ' in sound else 'ˈɪt')
            text = f'{word}, {word}, {word}.'
            start = 2 * len(word) + 4
            with torch.no_grad():
                out = model(text, packs[voice][len(text) - 1], speed, return_output=True)
            at, end = (int(out.pred_dur[:n + 1].sum()) * HOP for n in (start, start + len(sound)))
            yield 'böğin', finish(out.audio.numpy()[at:end])
        for how, text, start in (('yakka', ps, 0), ('uçlik', f'{ps[:-1]}, {ps[:-1]}, {ps}', 2 * len(ps) + 2)):
            if how == 'uçlik' and ',' in ps:
                continue  # ibora özi yetarliça uzun
            with torch.no_grad():
                out = model(text, packs[voice][len(text) - 1], speed, return_output=True)
            at = int(out.pred_dur[:start + 1].sum()) * HOP if start else 0
            yield how, finish(out.audio.numpy()[at:])

    wants = {a['id']: ear_tokens(a['ipa'], vocab) for a in todo}
    results = {v: [] for v in VOICES}
    for a in todo:
        ps = to_kokoro(a['ipa'], a['kind'])
        unknown = [c for c in ps if c not in model.vocab]
        if unknown:
            raise SystemExit(f"XATO: {a['id']}: Kokoro bilmaydigan belgi {unknown}")
        want = wants[a['id']]
        vowel = len(want) == 1 and want[0] in SHORT_VOWELS
        for voice in VOICES:
            tries = []
            for speed in SPEEDS:
                for how, x in speak(ps, voice, speed, a['kind']):
                    logp, got = listen(x)
                    bad = score(logp, want)
                    if vowel:  # yakka unli: qöşni unlilardan ajralişi muhim
                        bad += max(0, bad - min(score(logp, [v]) for v in SHORT_VOWELS if v != want[0]))
                    tries.append((bad, f'{how} {speed}', got, x, logp))
            bad, how, got, x, logp = min(tries, key=lambda t: t[0])
            rank = ''
            if vowel:
                rank = ' | unlilar: ' + ' '.join(f'{v}={score(logp, [v]):.1f}' for v in SHORT_VOWELS)
            results[voice].append((bad, x))
            print(f"ESHITILDI {voice} {bad:5.2f} {a['id']} {a['transcript']} /{a['ipa']}/ eşitildi: {got} ({how}, {len(x) / RATE:.2f}s){rank}", flush=True)

    mean = {v: sum(b for b, _ in r) / len(r) for v, r in results.items()}
    best = min(mean, key=mean.get)
    print('ESHITILDI örtaça:', {v: round(m, 2) for v, m in mean.items()}, 'tanlandi:', best)
    for a, (_, x) in zip(todo, results[best]):
        sf.write(ROOT / 'public' / a['src'], x, RATE, subtype='PCM_16')


def test():
    cases = {('eɪ', 'letter-name'): 'ˈA.', ('ˈæpəl', 'word'): 'ˈæpᵊl.', ('ˈteɪbəl', 'word'): 'tˈAbᵊl.', ('p', 'sound'): 'pə', ('ʌmˈbrɛlə', 'word'): 'ʌmbɹˈɛlə.',
             ('juː', 'letter-name'): 'jˈu.', ('ˈæktɚ', 'word'): 'ˈæktəɹ.', ('kəmˈpjuːtɚ', 'word'): 'kəmpjˈutəɹ.', ('eɪ æz ɪn ˈæpəl', 'phrase'): 'ˈA, æz ɪn ˈæpᵊl.'}
    for (ipa, kind), want in cases.items():
        assert to_kokoro(ipa, kind) == want, (ipa, to_kokoro(ipa, kind), want)
    assert ear_tokens('ʌmˈbrɛlə', {*'ʌmbɹɛlə'}) == [*'ʌmbɹɛlə'] and ear_tokens('ˈɑn', {'ɑː', 'n'}) == ['ɑː', 'n'] and ear_tokens('juː', {'ju', 'j', 'uː'}) == ['j', 'uː']


if __name__ == '__main__':
    test()
    if sys.argv[1] != '--test':
        main(sys.argv[1])
