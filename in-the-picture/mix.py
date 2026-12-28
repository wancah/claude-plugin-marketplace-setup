"""Score and foley for IN THE PICTURE, from the picture's own events.json. 120 bpm, A major, 50 s -> out/mix.wav"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar')); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sampler as S
from core.audio.sfx import SR, add, bp, lp, hp, env_exp, t_
DUR = 50.0; N = int(DUR * SR); rng = np.random.default_rng(7); S.seed(4)
EV = json.load(open(f'{HERE}/events.json'))['ev']
buf = lambda: np.zeros((N, 2), np.float32)
ns = lambda d: rng.standard_normal(int(round(d * SR)))
fade = lambda x, a=.002: x * np.minimum(1, np.arange(len(x)) / (a * SR))
def put(b, x, t, g=1., pan=0.):
    if 0 <= t < DUR: add(b, np.asarray(x, np.float32), t, g, float(np.clip(pan, -1, 1)))

# ------------------------------------------------------------------ score
mus, hits = [], []                      # mus: the band (cut dead at the silences). hits: the characters' own voices
n = lambda t, i, p, d, v, pan=0., b=None: (mus if b is None else b).append((t, i, p, d, v, pan))
drum = lambda t, i, var, v, pan=0., b=None: (mus if b is None else b).append((t, i, var, None, v, pan))
LEG = ['A4', 'C#5', 'E5']               # three tripod legs, three notes: the film's motif
CH = [('A2', ['A3', 'C#4', 'E4', 'A4', 'C#5', 'E5']), ('F#2', ['F#3', 'A3', 'C#4', 'F#4', 'A4', 'C#5']), ('D2', ['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5']), ('E2', ['E4', 'G#4', 'B4', 'E5', 'G#5', 'B5'])]
RIFF = [0, None, 3, 4, None, 5, 4, 2]   # eighths
def groove(a, b, lv, c0=0):             # lv: how many layers are in
    for k in range(int(round((b - a) / 2))):
        t0 = a + 2 * k; root, ar = CH[(c0 + k) % 4]; r = S.midi(root)
        for q, m, v in [(0, 0, .8), (.75, 0, .5), (1, 7, .65), (1.5, 12, .6), (1.75, 7, .45)]:
            if lv >= 1: n(t0 + q, 'jazz_bass', r + m, .42, v, -.05)
        for e, i in enumerate(RIFF):
            if i is not None and lv >= 1: n(t0 + e * .25, 'marimba', ar[i], .5, .62 - .12 * (e % 2), .25)
            if lv >= 4 and e % 2 == 0: n(t0 + e * .25 + .125, 'marimba', S.midi(ar[5 - e // 2]) , .3, .36, -.35)
        for q in range(4):
            drum(t0 + q * .5, 'bass_drum', None, .55 if q % 2 == 0 else .42)
            if lv >= 2: drum(t0 + q * .5 + .25, 'shaker', 'up', .42, .4); drum(t0 + q * .5, 'shaker', 'down', .5, .4)
            if lv >= 3 and q % 2: drum(t0 + q * .5, 'claps', 'group', .66, .12)
            if lv >= 4: drum(t0 + q * .5 + .375, 'shaker', 'up', .3, -.4); drum(t0 + q * .5 + .125, 'shaker', 'up', .3, -.4)
def legs(t0, v=.8, extra=()):
    for i, p in enumerate(LEG):
        for ins in ('marimba', *extra): n(t0 + i * .5, ins, p, 1.0, v, [-.2, .05, .3][i], hits)
# 0-4: his ritual is the count-in
drum(0, 'bass_drum', None, .9, 0, hits); legs(.5, .85)
n(2, 'jazz_bass', 'A2', .45, .85); n(2, 'marimba', 'A4', .6, .6, .2); n(2.5, 'jazz_bass', 'C#3', .4, .7); n(2.5, 'marimba', 'C#5', .5, .55, .2); n(3, 'jazz_bass', 'D3', .4, .8); n(3, 'marimba', 'F#5', .5, .6, .2); n(3.5, 'jazz_bass', 'E3', .4, .85); n(3.5, 'marimba', 'G#5', .5, .7, .2)
for i in range(4): drum(2 + i * .5, 'bass_drum', None, .5); drum(2.25 + i * .5, 'shaker', 'up', .4, .4)
for i in range(3): drum(3.5 + i * .125 + .125, 'snare', 'on', .2 + .1 * i, -.1)
groove(4, 8, 2); groove(8, 12, 3, 2); groove(12, 16, 3); groove(16, 20, 4)
for t, p in [(4.5, 'E5'), (5, 'A5'), (7, 'C#5'), (7.25, 'E5'), (7.5, 'F#5')]: n(t, 'kalimba', p, .8, .6, -.3)
for i, t in enumerate(np.arange(8.75, 11.4, .5)): n(t, 'vibraphone', ['F#5', 'A5', 'B5', 'E5', 'F#5', 'A5'][i], .7, .55, -.3)
for i, t in enumerate(np.arange(12, 14.9, .5)): n(t, 'vibraphone', ['A5', 'E5', 'C#6', 'E5', 'A5', 'F#5'][i], .5, .6, -.25)
for i, p in enumerate(['E5', 'F#5', 'A5', 'C#6']): n(16 + i, 'vibraphone', p, .9, .7, -.25)
for i in range(8): drum(19 + i * .125, 'snare', 'on', .18 + .05 * i, -.1)
# 26-33: the motif again when the legs come down, and the beat rebuilt one voice at a time
legs(29, .8, ('kalimba',))
for k, t in enumerate(np.arange(30.5, 33, .25)):
    n(t, 'kalimba', ['A4', 'E4', 'C#5', 'A4', 'F#4', 'C#5'][k % 6], .8, .5 + .02 * k, -.2)
for t, p in [(31, 'A2'), (31.5, 'E3'), (32, 'F#2'), (32.5, 'E2')]: n(t, 'jazz_bass', p, .45, .7)
for t in (32, 32.25, 32.5, 32.75): drum(t, 'shaker', 'down' if t % .5 == 0 else 'up', .38, .4)
# 33-37.5: one more voice with every pupil who arrives
for k in range(5):
    t0 = 33 + k; root, ar = CH[[0, 1, 2, 3, 3][k]]
    if t0 >= 37.5: break
    for e in range(4): n(t0 + e * .25, 'kalimba', ar[[0, 3, 4, 2][e]] if S.midi(ar[[0, 3, 4, 2][e]]) <= 73 else 'C#5', .8, .5, -.2)
    n(t0, 'jazz_bass', root, .6, .8); n(t0 + .5, 'jazz_bass', S.midi(root) + 7, .4, .6)
    for e in range(4): drum(t0 + e * .25, 'shaker', 'down' if e % 2 == 0 else 'up', .42, .4)
    if t0 >= 34:
        for e in range(4): n(t0 + e * .25, 'marimba', ar[[3, 5, 4, 5][e]], .4, .42 + .04 * k, .25)
    if t0 >= 35: drum(t0, 'bass_drum', None, .55); drum(t0 + .5, 'bass_drum', None, .45)
    if t0 >= 36: drum(t0 + .5, 'claps', 'group', .6, .1)
for i, p in enumerate(['C#5', 'E5', 'F#5', 'A5', 'B5', 'C#6']): n(34.5 + i * .5, 'vibraphone', p, .9, .72, [-.2, .2, -.4, .4, -.55, .55][i], hits)
for i in range(3): drum(37.5 + i * .5, 'claps', 'group', .95, 0, hits); drum(37.5 + i * .5, 'bass_drum', None, .75, 0, hits); n(37.5 + i * .5, 'marimba', LEG[i], .5, .85, .1, hits)
# 39.5: the hit, then only a held chord
drum(39.5, 'bass_drum', None, 1.0, 0, hits); drum(39.5, 'claps', 'group', .9, 0, hits)
for p, pn in [('A3', -.4), ('E4', .3), ('C#5', -.2), ('B5', .35)]: hits.append(dict(t=39.5, inst='violins', pitch=p, dur=2.2, vel=.52, pan=pn, attack=.05, release=.9))
for i, p in enumerate(['A3', 'E4', 'A4', 'C#5', 'E5', 'B5']): n(39.5 + i * .018, 'vibraphone', p, 3.0, .75, -.3 + i * .12, hits)
n(39.5, 'jazz_bass', 'A1', 2.2, .95, 0, hits)
# 42-50: two of them, the motif on both instruments
groove(42, 46, 2); groove(42, 46, 0)
n(43, 'marimba', 'A5', .8, .9, 0, hits); n(43, 'kalimba', 'A4', .8, .9, 0, hits); drum(43, 'claps', 'solo', .7, 0, hits)
n(44, 'vibraphone', 'E5', .9, .7, -.2); n(44.5, 'vibraphone', 'A5', 1.4, .75, -.2); n(45.25, 'kalimba', 'E4', .5, .6, .1)
for i, p in enumerate(LEG):
    for ins in ('marimba', 'kalimba'): n(46 + i * .25, ins, p if ins == 'marimba' or i < 2 else 'E4', 1.6, .72, [-.2, .05, .3][i], hits)
for i, p in enumerate(['A2', 'E3', 'A3', 'C#4', 'B4']): n(46.5 + i * .02, 'vibraphone' if i > 1 else 'jazz_bass', p, 3.0, .7, -.3 + .15 * i, hits)

GAIN = {'jazz_bass': .85, 'marimba': .8, 'bass_drum': .85, 'shaker': .38, 'claps': .42, 'kalimba': .8, 'vibraphone': .55, 'violins': .42, 'snare': .4}
def play(evs):
    b = buf()
    for e in evs:
        if isinstance(e, dict): x = S.note(e['inst'], e['pitch'], e['dur'], e['vel'], attack=e['attack'], release=e['release']); put(b, x, e['t'], GAIN[e['inst']], e['pan']); continue
        t, i, p, d, v, pan = e
        x = S.hit(i, p, v) if d is None else S.note(i, p, d, v)
        if i == 'bass_drum': x = x[:int(.42 * SR)] * np.linspace(1, 0, int(.42 * SR)) ** 1.2 if t not in (0, 39.5) else x
        put(b, x, t + (0 if d is None else rng.uniform(-.004, .004) if t > .01 else 0), GAIN[i], pan)
    return b
band, solo = play(mus), play(hits)
def cut(b, a, c, f=.02):                # stop dead between a and c
    g = np.ones(N); i, j, k = int(a * SR), int(c * SR), int(f * SR); g[i:i + k] = np.linspace(1, 0, k); g[i + k:j] = 0; return b * g[:, None]
band = cut(cut(cut(band, 15.0, 15.49), 20.0, 29.0), 38.72, 41.99)
wet = lambda b, s, m: S.room(b, size=s, mix=m)
music = wet(band, .35, .14) + wet(solo, .62, .26)

# ------------------------------------------------------------------ foley
def splash(d=.35, v=1., bright=1.):     # a foot in shallow water: slap, spray, a few bubbles
    x = bp(ns(d), 500, 5200 * bright) * env_exp(d, d * .20) * .8 + bp(ns(d), 180, 700) * env_exp(d, .035) * 1.4
    for _ in range(int(3 + 6 * v)):
        f0 = rng.uniform(500, 1500); L = rng.uniform(.02, .05); tt = t_(L); b = np.sin(2 * np.pi * (f0 * tt + f0 * 6 * tt * tt)) * np.sin(np.pi * tt / L) * rng.uniform(.1, .3); a = int(rng.uniform(.02, d - .07) * SR); x[a:a + len(b)] += b
    return fade(x, .001) * v * .5
def clack(p=1.):                        # tripod leg: a sliding rattle, then the lock
    d = .22; x = sum(a * np.sin(2 * np.pi * f * p * t_(d)) * env_exp(d, q) for f, a, q in [(620, .7, .03), (1480, .5, .022), (2730, .4, .015), (4180, .25, .010)]) + hp(ns(d), 2500) * env_exp(d, .006) * .5
    r = hp(ns(.07), 3000) * np.linspace(.02, .10, len(ns(.07))) ; return np.concatenate([r, fade(x, .0004)]), .07
def shutter(v=1.):                      # mirror up, curtain, mirror down
    x = np.zeros(int(.22 * SR))
    for at, f, g in [(0, 1700, .9), (.052, 2600, .55), (.095, 1250, .8)]:
        d = .05; y = bp(ns(d), f * .6, min(f * 3.2, 11000)) * env_exp(d, .006) + .5 * np.sin(2 * np.pi * f * .32 * t_(d)) * env_exp(d, .010); i = int(at * SR); x[i:i + len(y)] += fade(y, .0003) * g
    return x * v
def cloth(d=.22): return bp(ns(d), 700, 4200) * np.sin(np.pi * np.linspace(0, 1, int(round(d * SR)))) ** 2 * .22
def whoosh(d, lo=300, hi=2600):
    x = ns(d); u = np.linspace(0, 1, len(x)); return (bp(x, lo, 900) * (1 - u) + bp(x, 800, hi) * u) * np.sin(np.pi * u ** 1.6) ** 2 * .8
def bell(d=2.6):                        # an electric school bell: a hammer at 17 Hz on a small gong
    x = np.zeros(int(d * SR)); L = .5; tt = t_(L); one = sum(a * np.sin(2 * np.pi * f * tt + p) * np.exp(-tt / q) for f, a, q, p in [(1180, .5, .30, 0), (1912, .7, .25, 1), (2830, .55, .18, 2), (3955, .35, .12, .5), (5210, .2, .07, 1.5)])
    for k in range(int(1.25 * 17)):
        i = int(k / 17 * SR); m = min(len(one), len(x) - i); x[i:i + m] += one[:m] * rng.uniform(.8, 1)
    return x * np.minimum(1, np.exp(-(t_(d) - 1.25) / .35)) * .22
def drop(f=900): tt = t_(.12); return np.sin(2 * np.pi * (f * tt + f * 5 * tt * tt)) * np.exp(-tt / .025) * .6
def thud(f=95, d=.22): return np.sin(2 * np.pi * f * (t_(d) - .8 * t_(d) ** 2)) * env_exp(d, .05) + lp(ns(d), 900) * env_exp(d, .012)
def slap(): return bp(ns(.12), 700, 5000) * env_exp(.12, .012) * 1.3 + .5 * np.sin(2 * np.pi * 420 * t_(.12)) * env_exp(.12, .012)

fol = buf(); P = lambda x, t, g=1., pan=0.: put(fol, x, t, g, pan); LEGP = [1., 1.12, 1.26]
for e in EV:
    t, k, pan, v = e['t'], e['type'], e.get('pan', 0), e.get('v', 1)
    if k == 'plant': P(splash(.6, 1.2), t, .95); P(thud(120), t, .6)
    elif k == 'leg': x, pre = clack(LEGP[e['i']]); P(x, max(0, t - pre), .62, [.2, -.2, 0][e['i']]); P(splash(.3, .5), t + .02, .45)
    elif k == 'cloth': P(cloth(), t - .05, 1., pan)
    elif k == 'cap': P(cloth(.16), t - .04, 1.5, pan); P(slap(), t + .05, .18, pan)
    elif k == 'latch': x, pre = clack(1.6); P(x, t - pre, .6); P(thud(210, .1), t, .3)
    elif k == 'shutter': P(shutter(), t, .85 if t < 20 else 1.)
    elif k == 'step': P(splash(.34, .9), t, .55, pan)
    elif k == 'steps': [P(splash(.28, .5 * max(.15, v)), t + rng.uniform(0, .03), .34 * max(.1, v), pan + q) for q in (-.2, .15)]
    elif k == 'patter': P(splash(.18, .6, 1.4), t, .34 * v, pan)
    elif k == 'run': P(splash(.3, .9), t, .46 * v, pan)
    elif k == 'whip': P(whoosh(.62), t, .9, .2)
    elif k == 'dance': [P(splash(.26, .6), t + rng.uniform(0, .012), .36, q) for q in (-.6, -.2, .2)]
    elif k == 'jump': [P(splash(.35, .9), t + rng.uniform(0, .015), .40, q) for q in ((-.6, 0, .4) if t < 20 else (-.7, -.4, -.1, .2, .5, .75))]; P(whoosh(.45), t, .5)
    elif k == 'land': [P(splash(.5, 1.2), t + rng.uniform(0, .012), .50, q) for q in (-.6, -.2, .2)]
    elif k == 'kick': P(thud(150, .16), t, .75); P(splash(.4, 1.), t, .5, -.4); P(whoosh(.45, 400, 1800), t + .02, .35, .3)
    elif k == 'drum': P(thud([92, 120][e['i'] % 2], .32), t, .55, -.2)
    elif k == 'hats': P(whoosh(.5, 500, 3500), t - .06, .6, -.3)
    elif k == 'flag': P(cloth(.4), t, 1.5, -.1); P(bp(ns(.1), 200, 1200) * env_exp(.1, .02), t + .12, .5, 0)
    elif k == 'bell': P(bell(), t, .62, -.35)
    elif k == 'drip': P(drop(rng.uniform(800, 1200)), t, .36, rng.uniform(-.3, .3))
    elif k == 'arrive': P(splash(.45, 1.1), t, .55, pan)
    elif k == 'freeze': P(lp(ns(1.6), 5000) * env_exp(1.6, .35) * .5, t, .55); P(thud(60, .5), t, .9)
    elif k == 'hop': P(splash(.25, .6), t, .4, .3)
    elif k == 'five': P(slap(), t, 1.05, .1)
    elif k == 'landsmall': P(splash(.35, .9), t, .5, .3)
    elif k == 'word': P(splash(.3, .4), t, .28, -.5)
for t in (28.0, 28.5): P(drop(1500 if t == 28 else 700), t, .22, -.3 if t == 28 else 0)   # he points / "me?"
air = lp(ns(DUR), 700) * .6 + bp(ns(DUR), 900, 2600) * .12; tt = np.arange(N) / SR; swell = .6 + .4 * np.sin(2 * np.pi * tt / 9.3 + 1) * np.sin(2 * np.pi * tt / 5.7)
lap = bp(ns(DUR), 400, 1800) * np.clip(np.sin(2 * np.pi * tt / 2.9) * np.sin(2 * np.pi * tt / 1.7), 0, 1) ** 2 * .35
lvl = np.interp(tt, [0, 4, 19.9, 20.4, 28.8, 31, 38.7, 38.8, 39.5, 42, 50], [.7, .5, .5, 1.5, 1.5, .8, .6, 1.5, .8, .7, 1.0])
bed = np.stack([(air + lap) * swell, (np.roll(air, 4801) + np.roll(lap, 9001)) * swell[::-1]], 1) * lvl[:, None] * .11
key = np.abs(fol).max(1); e = np.convolve(key[::48], np.hanning(120) / 60, 'same'); duck = 1 - .22 * np.clip(np.interp(np.arange(N), np.arange(len(e)) * 48, e) * 4, 0, 1)
fol = S.room(fol.astype(np.float32), size=.3, mix=.10)
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
mix = music * duck[:, None] * .62 + fol * .55 + bed; mix = hp(mix.T, 32).T
for a, b, nm in [(0, 4, 'ritual'), (4, 8, 'walk'), (8, 16, 'run/dance'), (16, 20, 'cuts'), (22, 26, 'alone'), (26, 29, 'returns'), (33, 37, 'arrivals'), (38.75, 39, 'gap'), (39.5, 42, 'freeze'), (42, 47, 'end')]:
    s = slice(int(a * SR), int(b * SR)); print(f'{nm:10s} mix {db(mix[s]):6.1f}  music {db(music[s] * .62):6.1f}  foley {db(fol[s] * .55):6.1f}  bed {db(bed[s]):6.1f}')
sp = np.abs(np.fft.rfft(mix.mean(1))) ** 2; fr = np.fft.rfftfreq(N, 1 / SR); print('bands dB', {f'{a}-{b}': round(10 * np.log10(sp[(fr >= a) & (fr < b)].sum() / sp.sum()), 1) for a, b in [(20, 120), (120, 500), (500, 2000), (2000, 8000)]})
mix *= np.minimum(1, (DUR - tt) / .8)[:, None]; pk = np.abs(mix).max(); print('peak', round(float(pk), 2)); mix = np.tanh(mix / pk * 1.25) * .8
sf.write(f'{HERE}/out/mix.wav', mix.astype(np.float32), SR, subtype='PCM_24')
open(f'{HERE}/out/credits_audio.txt', 'w').write('\n'.join(S.credits(list(GAIN))) if not isinstance(S.credits(list(GAIN)), str) else S.credits(list(GAIN)))
