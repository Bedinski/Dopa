"""Makes the materials for everything indoors: assets/surf-rooma.webp and surf-roomb.webp.
   python3 -I tools/build-room.py assets [preview folder]
Six gray pictures share two files, one to a color channel, and all of them tile. Middle gray leaves the color of a thing as it is.
a: red wood grain, green woven cloth, blue painted plaster. b: red worn metal, green polished stone, blue carpet."""
import sys, os
import numpy as np
from PIL import Image

OUT = sys.argv[1]
PREV = sys.argv[2] if len(sys.argv) > 2 else None
N = 1024


def blur(a, rx, ry=None):
    """a wide blur that wraps around the edges, so the result still tiles"""
    ry = rx if ry is None else ry; y = np.fft.fftfreq(N)[:, None]; x = np.fft.rfftfreq(N)[None]
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * np.pi ** 2 * ((rx * x) ** 2 + (ry * y) ** 2)), a.shape)


def noise(seed, rx, ry=None):
    a = blur(np.random.default_rng(seed).standard_normal((N, N)), rx, ry); return (a - a.mean()) / a.std()


def step(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)


def bend(a, dx, dy):
    """the same picture seen through moving water"""
    y, x = np.mgrid[0:N, 0:N].astype(float); x = (x + dx) % N; y = (y + dy) % N; i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i, y - j
    p = lambda b, c: a[b % N, c % N]; return (p(j, i) * (1 - u) + p(j, i + 1) * u) * (1 - v) + (p(j + 1, i) * (1 - u) + p(j + 1, i + 1) * u) * v


def wood():
    y = np.mgrid[0:N, 0:N][0] / N; ring = y * 16 + noise(1, 330, 60) * .8 + noise(2, 70, 14) * .1; r = ring % 1
    grain = step(r, .1, .85) - step(r, .9, 1.0); pores = np.clip(-noise(3, 26, 1.0) - 1.1, 0, 2); fiber = noise(4, 70, 1.4)
    return .56 - .2 * grain + .035 * fiber + .06 * noise(5, 150, 30) - .13 * pores


def cloth():
    y, x = np.mgrid[0:N, 0:N].astype(float); k = 2 * np.pi * 96 / N; over = ((np.floor(x * 96 / N) + np.floor(y * 96 / N)) % 2)
    w = np.where(over > 0, np.abs(np.sin(x * k / 2)), np.abs(np.sin(y * k / 2))); folds = bend(noise(11, 46, 22), noise(12, 90) * 40, noise(13, 90) * 40)
    return .44 + .15 * w + .05 * noise(14, 2.2) + .07 * folds + .03 * noise(15, 120)


def plaster():
    roll = noise(21, 2.6) * .5 + noise(22, 6) * .5; scuff = np.clip(noise(23, 20, 1.6) - 2.1, 0, 1.4)
    return .5 + .035 * roll + .045 * noise(24, 130) + .035 * noise(25, 45) - .1 * scuff


def metal():
    brush = noise(31, 90, .9); smear = noise(32, 60, 30); wear = np.clip(noise(33, 14) + .6 * noise(34, 3) - 1.7, 0, 1.6)
    thin = np.zeros((N, N)); r = np.random.default_rng(35)
    for _ in range(150):
        x, y, a, l = r.uniform(0, N), r.uniform(0, N), r.normal(0, .5) + (r.random() < .3) * 1.2, r.uniform(20, 170); t = np.arange(0, l, .5); thin[(y + np.sin(a) * t).astype(int) % N, (x + np.cos(a) * t).astype(int) % N] = r.uniform(.3, 1)
    return .5 + .03 * brush + .05 * smear - .12 * wear + .16 * blur(thin, .7)


def stone():
    a = bend(noise(41, 60), noise(42, 45) * 60, noise(43, 45) * 60); vein = np.exp(-(a / .045) ** 2) * step(noise(44, 90), -.3, 1.2); b = bend(noise(45, 30), noise(46, 30) * 40, noise(47, 30) * 40); fine = np.exp(-(b / .03) ** 2) * step(noise(48, 70), .2, 1.4)
    return .53 + .05 * noise(49, 80) + .03 * noise(50, 14) + .015 * noise(51, 1.2) - .2 * vein - .1 * fine


def carpet():
    tuft = noise(61, 2.0) * .6 + noise(62, 1.0) * .4; tread = noise(63, 110)
    return .48 + .085 * tuft + .05 * tread + .035 * noise(64, 30, 18)


for name, parts in (('surf-rooma', (wood, cloth, plaster)), ('surf-roomb', (metal, stone, carpet))):
    a = np.stack([p() for p in parts], -1); im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im.save(os.path.join(OUT, name + '.webp'), quality=86, method=6); print(name, os.path.getsize(os.path.join(OUT, name + '.webp')) // 1000, 'kB', a.mean((0, 1)).round(3), a.std((0, 1)).round(3))
    if PREV: Image.fromarray(np.concatenate([np.asarray(im)[:512, :512, i] for i in range(3)], 1)).save(os.path.join(PREV, name + '.png'))
