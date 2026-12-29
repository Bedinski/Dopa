"""What people on the street can wear and whose face they have. See tools/build-crowd.py."""
import numpy as np
from PIL import Image, ImageDraw
from __main__ import cut, more, under, Piece, SEX, proxy, shell, loft, solid, ball, box, tube, drape, noise, lin, lum, ease, pic, blur, Net, normals, BT, B, BI, BONES
from cast import CAST
A = np.array; hexc = lambda h: lin(A([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255)
m = lambda **k: dict(dict(sex='male', eth={'caucasian': 1}, skin='young_caucasian_male', brows='eyebrow001'), **k); f = lambda **k: dict(dict(sex='female', eth={'caucasian': 1}, skin='young_caucasian_female', brows='eyebrow011'), **k)
# the faces of the close-ups, and a few more. A face knows its age: grey hair belongs to the old ones
WHO = ['hero', 'lou', 'vin', 'dice', 'baron', 'vendor', 'dealer', 'beggar', 'preacher', 'thug', 'cop', 'muscle', 'camo', 'biker', 'corner1', 'corner2', 'corner3', 'busker', 'party', 'marisol', 'imani', 'yuki', 'dana', 'rocky', 'celeste', 'juno', 'priya', 'anna', 'bree', 'cleo', 'sloan']
HEADS = {k: CAST[k] for k in WHO}
HEADS['ken'] = m(age=.2, eth={'asian': 1}, skin='young_asian_male', brows='eyebrow006', face={'head/head-oval': .5, 'cheek/cheek-bones-incr': .4, 'nose/nose-width2-incr': .2}, skinfx=dict(stubble=.3))
HEADS['mo'] = m(age=.3, eth={'african': .7, 'caucasian': .3}, skin='middleage_african_male', brows='eyebrow009', face={'head/head-round': .5, 'mouth/mouth-scale-horiz-incr': .3, 'chin/chin-width-incr': .3}, skinfx=dict(tone=[1.2, 1.18, 1.15], beard=.7))
HEADS['sam'] = m(age=.1, eth={'caucasian': .8, 'asian': .2}, skin='young_caucasian_male', brows='eyebrow010', face={'head/head-oval': .6, 'nose/nose-point-up': .3, 'ears/ear-wing-incr': .3}, skinfx=dict(tone=[1, .94, .9], stubble=.35))
HEADS['gran'] = f(age=1, eth={'caucasian': .7, 'african': .3}, skin='old_caucasian_female', brows='eyebrow010', face={'head/head-round': .4, 'eyes/eye-bag-incr': .6, 'mouth/mouth-angles-down': .2}, skinfx=dict(tone=[.96, .92, .88]))

HEADS['beggar'] = dict(HEADS['beggar'], skinfx=dict(tone=[.95, .88, .82], beard=.8, hair=[.5, .47, .43], bags=.5, dirt=.12)) # half the old men in town share this face
# the plain face of the base mesh looks grim: at ease people keep the corners of their mouth up
for k, c in HEADS.items(): c = HEADS[k] = dict(c); c['face'] = {'mouth/mouth-angles-up': .45 if c.get('age', 0) < .6 else .25, **c.get('face', {})}

# ---------- cloth ----------
def seams(X, *ys, k=.3, w=.004):
    for y in ys: X.f *= 1 - k * np.exp(-((X.p[..., 1] - y) / w) ** 2)
def crease(X, k=.16, fx=9, fy=5, seed=1): X.f *= 1 + (noise(X.p * [1, .45, 1], fx, seed) - .5) * k * 2 + (noise(X.p * [1.3, .3, 1.3], fx * 2.6, seed + 1) - .5) * k
def rawly(X, mask, col): X.t[mask] = 0; X.r[mask] = col
def front(X, y0, y1, half): """coordinates of a picture on the chest, 0..1, and where it is"""; u = X.p[..., 0] / half * .5 + .5; v = (y1 - X.p[..., 1]) / (y1 - y0); return u, v, (u > 0) & (u < 1) & (v > 0) & (v < 1) & (X.p[..., 2] > .03) & (X.n[..., 2] > .1)
def stamp(X, im, y0, y1, half): u, v, q = front(X, y0, y1, half); a = np.asarray(im).astype(float) / 255; h, w = a.shape[:2]; s = a[(np.clip(v, 0, .999) * h).astype(int), (np.clip(u, 0, .999) * w).astype(int)]; k = q & (s[..., 3] > .5); X.t[k] = 0; X.r[k] = lin(s[..., :3])[k]
def sunset():
    im = Image.new('RGBA', (240, 240), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.ellipse((20, 10, 220, 210), fill=(226, 122, 58, 255))
    for i, y in enumerate(range(112, 214, 17)): d.rectangle((0, y, 240, y + 4 + i * 1.6), fill=(0, 0, 0, 0))
    d.polygon([(118, 230), (126, 230), (134, 96), (128, 96)], fill=(28, 34, 40, 255))
    for a in range(-3, 5): x = 131 + a * 21; d.polygon([(131, 98), (131 + a * 12, 70 + abs(a) * 5), (x, 92 + abs(a) * 11)], fill=(28, 34, 40, 255))
    return im
def tee(X): crease(X, .1); X.f *= 1 - .25 * np.exp(-((X.hem - .02) / .0025) ** 2) * (X.p[..., 1] > 1.42)
def hoody(X):
    p = X.p; crease(X, .2, 8, 4); f = (X.n[..., 2] > .15) & (p[..., 1] > .95) & (p[..., 1] < 1.2); w = .1 + .05 * ease(1.13, 1.06, p[..., 1]); e = np.maximum(np.abs(p[..., 0]) - w, np.abs(p[..., 1] - 1.065) - .075); X.f *= 1 - .45 * np.exp(-(e / .0035) ** 2) * f; X.f *= 1 + .12 * (e < 0) * f
    c = (X.n[..., 2] > .1) & (np.abs(np.abs(p[..., 0]) - .028) < .0045) & (p[..., 1] > 1.26) & (p[..., 1] < 1.42); X.f *= np.where(c, 1.5, 1); X.f *= 1 - .4 * np.exp(-((X.hem - .055) / .004) ** 2) - .16 * (X.hem < .055) * (np.sin(np.arctan2(p[..., 0], p[..., 2]) * 90) > 0)
def tee_print(X): tee(X); stamp(X, sunset(), 1.13, 1.37, .115)
def tee_stripe(X): tee(X); X.r *= np.where((X.p[..., 1] * 1000 % 46 < 17) & (np.abs(X.p[..., 0]) < .3), .34, 1.)[..., None]
def flowers(X): t = pic('outfit_toigo_dress_with_tiered_skirt.jpg', size=1024)[80:420, 60:400]; s = 2.2; a = np.arctan2(X.p[..., 0], X.p[..., 2]) * .17; u = np.where(np.abs(X.p[..., 0]) > .24, X.p[..., 0], a) * s % 1; v = (X.p[..., 1] + X.p[..., 2] * .3) * s % 1; h, w = t.shape[:2]; c = lin(t[(v * h).astype(int) % h, (u * w).astype(int) % w]); X.r = np.clip(c / .62, .05, 2) ** .9
def camo(X):
    p = X.p; r = np.ones(p.shape); a, b, c = noise(p, 13, 4), noise(p + 3, 16, 5), noise(p + 7, 21, 6); r[...] = [1, 1, 1]; r[a > .56] = [.36, .4, .36]; r[b > .62] = [1.9, 1.6, 1.25]; r[c > .68] = [.12, .13, .11]; X.r = r * np.clip(X.r, .6, 1.4)
def suit(X): l = lum(X.src); c = X.src[..., 2] - X.src[..., 0]; w = (l > .42) | ((c > .06) & (l > .12)); X.t[w] = 0; X.r = np.where(w[..., None], X.raw * [.92, .92, .9], X.r)
def shirted(X): w = X.alt > .5; X.t[w] = 0; X.r[w] = (A([.72, .7, .66]) * np.clip(X.r[..., :1], .6, 1.15))[w] # the shirt under a jacket is white
def copshirt(X):
    p = X.p; crease(X, .08); q = (X.n[..., 2] > .1) & (p[..., 1] > 1.18) & (p[..., 1] < 1.34) & (np.abs(np.abs(p[..., 0]) - .085) < .05); e = np.maximum(np.abs(np.abs(np.abs(p[..., 0]) - .085) - .05), 0); X.f *= 1 - .4 * np.exp(-(e / .003) ** 2) * q; X.f *= 1 - .45 * q * np.exp(-((p[..., 1] - 1.325) / .003) ** 2) - .3 * q * np.exp(-((p[..., 1] - 1.29) / .003) ** 2)
    b = (np.hypot((p[..., 0] - .085) / .8, p[..., 1] - 1.352) < .024) & (X.n[..., 2] > 0); rawly(X, b, hexc('#d8b04a')); b = (np.abs(p[..., 0] + .085) < .035) & (np.abs(p[..., 1] - 1.35) < .008) & (X.n[..., 2] > 0); rawly(X, b, hexc('#c8c8c8')); b = (np.abs(np.abs(p[..., 0]) - .29) < .032) & (np.abs(p[..., 1] - 1.455) < .05) & (np.abs(p[..., 2] + .01) < .036) & (X.n[..., 1] > .2); rawly(X, b, hexc('#1c2438')); b &= (np.abs(np.abs(p[..., 0]) - .29) < .024) & (np.abs(p[..., 2] + .01) < .027); rawly(X, b, hexc('#b8923a'))
def hivis(X):
    p = X.p; crease(X, .1); b = (np.abs(p[..., 1] - 1.13) < .022) | ((np.abs(np.abs(p[..., 0]) - .1) < .02) & (p[..., 1] > 1.15)); rawly(X, b, hexc('#c4c8c6')); z = (np.abs(p[..., 0]) < .004) & (p[..., 2] > 0); X.f *= np.where(z, .45, 1)
def plates(X):
    p = X.p; X.f *= 1 - .35 * (np.abs((p[..., 1] * 1000) % 34 - 17) < 3) * (p[..., 1] > 1.06) * (p[..., 1] < 1.33); X.f *= 1 - .18 * (np.abs((p[..., 0] * 1000) % 40 - 20) < 2) * (p[..., 1] < 1.33); w = np.asarray(word('POLICE', 260, 60)); u, v, q = front(X, 1.335, 1.385, .1); k = q & (w[(np.clip(v, 0, .99) * 60).astype(int), (np.clip(u, 0, .99) * 260).astype(int)] > 128); rawly(X, k, hexc('#d8d8d4')); u = 1 - (X.p[..., 0] / .12 * .5 + .5); v = (1.36 - p[..., 1]) / .06; q = (u > 0) & (u < 1) & (v > 0) & (v < 1) & (X.n[..., 2] < -.2); k = q & (w[(np.clip(v, 0, .99) * 60).astype(int), (np.clip(u, 0, .99) * 260).astype(int)] > 128); rawly(X, k, hexc('#d8d8d4'))
def word(s, w, h):
    from PIL import ImageFont
    im = Image.new('L', (w, h), 0); fo = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', int(h * .92)); d = ImageDraw.Draw(im); b = d.textbbox((0, 0), s, font=fo); t = Image.new('L', (b[2] - b[0], b[3] - b[1]), 0); ImageDraw.Draw(t).text((-b[0], -b[1]), s, font=fo, fill=255); im.paste(t.resize((w, h)), (0, 0)); return im
def leather(X):
    p = X.p; crease(X, .2, 12); X.f *= 1 + (noise(p, 60, 8) - .5) * .35; seams(X, 1.33, 1.15, k=.4); r = np.hypot(p[..., 0], p[..., 1] - 1.25); b = (X.n[..., 2] < -.2); rawly(X, b & (r < .085), hexc('#b8a888')); rawly(X, b & (r < .076), hexc('#5a1518')); s = b & (np.hypot(p[..., 0], p[..., 1] - 1.262) < .038); rawly(X, s, hexc('#d8d0bc')); s = b & (np.abs(p[..., 0]) < .02) & (np.abs(p[..., 1] - 1.222) < .016); rawly(X, s, hexc('#d8d0bc')); s = b & (np.hypot(np.abs(p[..., 0]) - .016, p[..., 1] - 1.262) < .011); rawly(X, s, hexc('#5a1518'))
def furry(X): p = X.p; X.f *= .62 + .75 * noise(p * [1, .5, 1], 55, 3) * (.6 + .8 * noise(p, 21, 9))
def knit(X): p = X.p; a = np.arctan2(p[..., 0], p[..., 2]); X.f *= 1 + .22 * np.sin(a * 60); X.f *= 1 - .4 * np.exp(-((X.hem - .05) / .004) ** 2)
def capcloth(X): p = X.p; a = np.arctan2(p[..., 0], p[..., 2] - .01); X.f *= 1 - .35 * np.exp(-(np.sin(a * 3) / .05) ** 2); X.f *= 1 - .25 * np.exp(-((X.hem - .012) / .002) ** 2)
def pockets(X): p = X.p; e = np.maximum(np.abs(p[..., 1] - .66) - .075, np.abs(p[..., 2] + .005) - .06); s = np.abs(X.n[..., 0]) > .5; X.f *= 1 - .4 * np.exp(-(e / .003) ** 2) * s - .35 * np.exp(-((p[..., 1] - .705) / .003) ** 2) * (e < 0) * s
def curls(X): p = X.p; a = noise(p, 120, 3) * .6 + noise(p, 60, 4) * .4; X.r[:] = 1; X.f *= .35 + 1.25 * ease(.3, .72, a); X.f *= 1 - .3 * ease(1.72, 1.6, p[..., 1])
def jean(X): X.r = np.clip(X.r, .35, 1.75)
def skinny(X):
    """nothing private in the picture: chest and hips of the women are plain skin"""
    calm(X); p = X.p; k = np.clip(ease(.14, .1, np.hypot(p[..., 1] - 1.28, 0)) + ease(1.08, 1.0, p[..., 1]) * ease(.7, .8, p[..., 1]), 0, 1)[..., None] * (np.abs(p[..., 0]) < .25)[..., None]; X.r = X.r * (1 - k) + k
def calm(X): l = np.maximum(lum(X.r), 1e-3)[..., None]; X.r = l * (X.r / l) ** .45 # one skin for every colour of it: red knees look sore on most
def skin_m(X): calm(X); p = X.p; k = (ease(1.0, .94, p[..., 1]) * ease(.7, .8, p[..., 1]) * (np.abs(p[..., 0]) < .2))[..., None]; X.r = X.r * (1 - k) + k
O = 'outfit_'; N_ = '_normal.jpg'
LOOKS = {
  'skin_m': dict(src='skin_young_caucasian_male.jpg', mode='hue', dens=.75, grain=.03, fold=.9, edge=0, paint=skin_m), 'skin_f': dict(src='skin_young_caucasian_female.jpg', mode='hue', dens=.75, grain=.03, fold=.5, edge=0, paint=skinny),
  'tee': dict(normal=O + 'male_casualsuit06' + N_, paint=tee), 'teep': dict(normal=O + 'male_casualsuit06' + N_, paint=tee_print, dens=1.15), 'tees': dict(normal=O + 'male_casualsuit06' + N_, paint=tee_stripe),
  'hoodie': dict(normal=O + 'male_casualsuit02' + N_, cav=3.2, fold=1.2, paint=hoody), 'longs': dict(normal=O + 'male_casualsuit02' + N_, paint=tee), 'shirt': dict(src=O + 'male_casualsuit03_solid.jpg', normal=O + 'male_casualsuit03' + N_, con=1.2), 'loud': dict(normal=O + 'male_casualsuit03' + N_, paint=flowers), 'copshirt': dict(normal=O + 'male_casualsuit03' + N_, paint=copshirt, dens=1.15),
  'jack': dict(src=O + 'male_casualsuit05.jpg', normal=O + 'male_casualsuit05' + N_, con=.8), 'camojack': dict(src=O + 'male_casualsuit05.jpg', normal=O + 'male_casualsuit05' + N_, con=.5, paint=camo), 'rolled': dict(src=O + 'male_casualsuit01.jpg', normal=O + 'male_casualsuit01' + N_, con=.9),
  'suit': dict(src=O + 'male_elegantsuit01.jpg', con=.5, paint=suit, fold=1.3), 'dbl': dict(paint=shirted, src=O + 'toigo_male_double-breasted_suit.jpg', normal=O + 'toigo_male_double-breasted_suit' + N_, con=.7), 'dinner': dict(paint=shirted, src=O + 'toigo_suit_with_dinner_jacket.jpg', normal=O + 'toigo_suit_with_dinner_jacket' + N_, con=1),
  'over': dict(src=O + 'male_worksuit01.jpg', normal=O + 'male_worksuit01' + N_, con=.8), 'jeans': dict(src=O + 'male_casualsuit06.jpg', normal=O + 'male_casualsuit06' + N_, con=.62, paint=jean), 'chino': dict(src=O + 'male_elegantsuit01.jpg', con=.5, fold=1.4), 'cargo': dict(normal=O + 'male_casualsuit06' + N_, paint=pockets), 'camopants': dict(normal=O + 'male_casualsuit06' + N_, paint=camo),
  'cloth': dict(paint=lambda X: crease(X)), 'hivis': dict(paint=hivis), 'plates': dict(paint=plates, dens=1.1), 'leather': dict(paint=leather, dens=1.1), 'fur': dict(paint=furry, grain=.5), 'plain': dict(dens=.8, max=48, fold=.2, edge=.1), 'knit': dict(paint=knit, dens=.9), 'capcloth': dict(paint=capcloth, dens=.9), 'shine': dict(dens=.6, fold=.4, edge=.2, grain=.03),
  'curls': dict(paint=curls, hair=True, edge=0, fold=.5, grain=.2), 'sneak': dict(src=O + 'shoes05.jpg', con=.8, dens=.8), 'oxford': dict(src=O + 'shoes01.jpg', con=.8, dens=.8), 'boot': dict(src=O + 'shoes02.jpg', con=.7, dens=.8), 'pump': dict(src=O + 'shoes03.jpg', con=.25, dens=.7),
  'ftee': dict(normal=O + 'female_casualsuit01' + N_, paint=tee), 'crop': dict(normal=O + 'female_sportsuit01' + N_, paint=tee), 'blouse': dict(src=O + 'female_elegantsuit01_solid.jpg', normal=O + 'female_elegantsuit01' + N_, con=1.2), 'fdbl': dict(paint=shirted, src=O + 'toigo_female_double-breasted_suit.jpg', normal=O + 'toigo_female_double-breasted_suit' + N_, con=.7),
  'fjeans': dict(src=O + 'female_casualsuit01.jpg', normal=O + 'female_casualsuit01' + N_, con=.62, paint=jean), 'fshorts': dict(src=O + 'female_casualsuit02.jpg', normal=O + 'female_casualsuit02' + N_, con=.62, paint=jean), 'pencil': dict(normal=O + 'female_elegantsuit01' + N_), 'legging': dict(normal=O + 'female_sportsuit01' + N_, cav=1.4),
  'cutout': dict(src=O + 'toigo_cut_out_dress.jpg', mode='hue', con=1), 'midi': dict(src=O + 'toigo_halter_dress_midi_solid.jpg', con=1, fold=1.3), 'gown': dict(src=O + 'toigo_halter_dress_with_fluted_skirt_solid.jpg', con=1, fold=1.3), 'tiered': dict(src=O + 'toigo_dress_with_tiered_skirt.jpg', mode='hue', white=.62, med=0, fold=1.2),
}
for h in ('short01', 'short02', 'short03', 'short04', 'culturalibre_hair_02', 'long01', 'ponytail01', 'bob01', 'bob02', 'braid01', 'rehmanpolanski_hair_bun_brown', 'toigo_inverted_bob', 'toigo_curled_under_bob'): LOOKS['h_' + h] = dict(thick=1.5, src=f'hair_{h}_dye.png', alpha=True, hair=True, con=1.25, grain=.2, fold=.4, edge=0, cav=0, dens=1.05, max=330)

# ---------- the wardrobe ----------
def wardrobe():
    out = []; M, F = SEX['male'], SEX['female']
    def mh(name, sex, src, look, n, take=None, trim=None, puff=0, fx=None, ch=None, bodies=None, gone=None, **k):
        """one or more parts of a MakeHuman outfit. trim(points) says what to keep; puff lifts it off the body"""
        X = SEX[sex]; e, pts, tri, uv, c, W, dead = proxy(src, bodies or X.shapes, sex, take); p = pts['avg'] if 'avg' in pts else next(iter(pts.values()))
        if trim: tri, k_, o, e2, t = cut(tri, p, trim); uv = np.einsum('tcv,tvd->tcd', k_, uv[o]); c = c[o]; W = more(W, e2, t); pts = {s: more(q, e2, t) for s, q in pts.items()}; p = pts['avg'] if 'avg' in pts else next(iter(pts.values()))
        if puff:
            for s in pts: n_ = normals(pts[s], tri); o = puff(p) if callable(puff) else puff; pts[s] = pts[s] + n_ * (o[:, None] if np.ndim(o) else o)
        if fx: W = fx(p, W)
        y = X.avg.p[dead][:, 1]; cov = under(X, p, tri); dead = np.union1d(cov, dead[(y > p[tri][..., 1].min() + .03) & (y < 1.0)]) if gone else cov
        out.append(Piece(name, sex, pts, tri, uv, ch(p, tri, c) if ch else c, look, W, n, gone=dead, **k)); return out[-1]
    top = lambda i, s: 'top' if s['mid'][1] > 1.08 else None; legs = lambda i, s: 'pants' if s['mid'][1] < .8 else None
    arm = lambda x: lambda c: np.abs(c[:, 0]) < x
    def sleeves(p, tri, c): c = c.copy(); return c
    # men: shirts
    for a, l in (('tee', 'tee'), ('teep', 'teep'), ('tees', 'tees')): mh(a, 'male', 'male_casualsuit06', l, 900, top, puff=.002)
    mh('longs', 'male', 'male_casualsuit02', 'longs', 900, top, puff=.002)
    mh('hoodie', 'male', 'male_casualsuit02', 'hoodie', 900, top, puff=lambda p: .012 * ease(.93, 1.0, p[:, 1]) * ease(.68, .6, np.abs(p[:, 0])) + .001)
    mh('shirt', 'male', 'male_casualsuit03', 'shirt', 1000, top, puff=.002); mh('loud', 'male', 'male_casualsuit03', 'loud', 950, top, trim=arm(.36), puff=lambda p: .006 + .012 * ease(.3, .36, np.abs(p[:, 0]))); mh('copshirt', 'male', 'male_casualsuit03', 'copshirt', 950, top, trim=arm(.36), puff=lambda p: .002 + .006 * ease(.3, .36, np.abs(p[:, 0])))
    jk = lambda i, s: 'top' if s['n'] > 3000 else 'top2' if s['mid'][1] > 1.05 and s['n'] < 1000 else None
    mh('jack', 'male', 'male_casualsuit05', 'jack', 1150, jk); mh('camojack', 'male', 'male_casualsuit05', 'camojack', 1150, lambda i, s: 'top' if s['mid'][1] > 1.05 else None)
    mh('rolled', 'male', 'male_casualsuit01', 'rolled', 950, trim=lambda c: c[:, 1] > .985); mh('suit', 'male', 'male_elegantsuit01', 'suit', 1100, top); mh('trous', 'male', 'male_elegantsuit01', 'chino', 620, legs)
    db = lambda i, s: 'top' if 3000 < s['n'] < 3300 else 'eye' if s['n'] == 872 else 'top2' if s['mid'][1] > 1.2 and s['n'] > 190 else None
    mh('dbl', 'male', 'toigo_male_double-breasted_suit', 'dbl', 1100, db, alt='top2'); mh('dinner', 'male', 'toigo_suit_with_dinner_jacket', 'dinner', 1150, lambda i, s: 'top' if s['n'] > 5000 else 'top2' if s['mid'][1] > 1.35 and s['n'] in (948, 388) else None, alt='top2', puff=lambda p: .014 * ease(1.12, 1.0, p[:, 1]) * (np.abs(p[:, 0]) < .3))
    mh('over', 'male', 'male_worksuit01', 'over', 1300, lambda i, s: 'pants' if i == 0 else 'top' if i == 1 else None)
    # men: legs
    mh('jeans', 'male', 'male_casualsuit06', 'jeans', 620, legs); mh('cargo', 'male', 'male_casualsuit06', 'cargo', 620, legs, puff=lambda p: .008 * ease(.95, .8, p[:, 1])); mh('camopants', 'male', 'male_casualsuit06', 'camopants', 620, legs, puff=lambda p: .008 * ease(.95, .8, p[:, 1]))
    def cloth(name, sex, inside, off, look, ch, n, it=6, stiff=0, **k):
        pts, tri, uv, W, inn = shell(sex, inside, off, it)
        if stiff: # hangs from the shoulders and does not follow the arms
            for s in 'LR': a = [i for i, b in enumerate(BONES) if b.endswith(s) and any(q in b for q in ('Arm', 'Wrist'))]; W[:, BI['Shoulder' + s]] += W[:, a].sum(1); W[:, a] = 0
        out.append(Piece(name, sex, pts, tri, uv, ch, look, W, n, gone=inn, **k)); return out[-1]
    low_back = lambda d: lambda p: d * (1 - .5 * ease(1.4, 1.46, p[:, 1]) * ease(.1, .065, np.abs(p[:, 0]))) + .026 * ease(1.24, 1.1, p[:, 1]) * ease(.03, -.03, p[:, 2]) # shirts hang away from the small of the back
    noarm = lambda p, x: np.abs(p[:, 0]) < x
    cloth('shorts', 'male', lambda p: (p[:, 1] < 1.0) & (p[:, 1] > .56) & noarm(p, .4), lambda p: .008 + .022 * ease(.85, .56, p[:, 1]), 'cloth', 'pants', 520, 14)
    cloth('trunks', 'male', lambda p: (p[:, 1] < 1.0) & (p[:, 1] > .66) & noarm(p, .4), lambda p: .007 + .02 * ease(.85, .66, p[:, 1]), 'cloth', 'pants', 460, 14)
    cloth('tank', 'male', lambda p: (p[:, 1] > .93) & (p[:, 1] < 1.52) & (np.abs(p[:, 0]) < .165 - .045 * ease(1.36, 1.46, p[:, 1]) + .5 * (p[:, 1] < 1.24)) & ~(p[:, 1] > np.where(p[:, 2] > -.02, 1.345, 1.43) + .12 * (np.abs(p[:, 0]) / .08) ** 4), .006, 'cloth', 'top', 620, 5)
    cloth('vest', 'male', lambda p: (p[:, 1] > 1.06) & (p[:, 1] < 1.5) & (np.abs(p[:, 0]) < .175 - .06 * ease(1.36, 1.46, p[:, 1]) + .5 * (p[:, 1] < 1.24)) & ~((p[:, 1] > 1.4) & (np.abs(p[:, 0]) < .055)), low_back(.036), 'plates', 'acc', 420, 16, stiff=1)
    cloth('hivis', 'male', lambda p: (p[:, 1] > .98) & (p[:, 1] < 1.5) & (np.abs(p[:, 0]) < .19 - .06 * ease(1.36, 1.46, p[:, 1]) + .5 * (p[:, 1] < 1.22)) & ~((p[:, 1] > 1.28 + 2.2 * np.abs(p[:, 0])) & (p[:, 2] > 0)) & ~((p[:, 1] > 1.44) & (np.abs(p[:, 0]) < .06)), low_back(.03), 'hivis', 'acc', 420, 14, stiff=1)
    cloth('cutv', 'male', lambda p: (p[:, 1] > .98) & (p[:, 1] < 1.5) & (np.abs(p[:, 0]) < .185 - .06 * ease(1.36, 1.46, p[:, 1]) + .5 * (p[:, 1] < 1.24)) & ~((np.abs(p[:, 0]) < .03 + .05 * ease(1.1, 1.45, p[:, 1])) & (p[:, 2] > .02)) & ~((p[:, 1] > 1.45) & (np.abs(p[:, 0]) < .06)), low_back(.034), 'leather', 'eye', 420, 12, stiff=1)
    # shoes for both
    for s, X in (('male', M), ('female', F)):
        for a, src, look in (('sneak', 'shoes05', 'sneak'), ('oxford', 'shoes01', 'oxford'), ('boot', 'shoes02', 'boot')) if s == 'male' else (('sneak', 'shoes05', 'sneak'), ('pump', 'shoes03', 'pump')): mh(a, s, src, look, 300, trim=None if a != 'pump' else lambda p: p[:, 1] < .05 + .045 * ease(-.03, -.075, p[:, 2]) + .012 * ease(.05, .1, p[:, 2]), take=lambda i, q: 'shoe' if q['n'] > 1000 else 'raw' if q['n'] > 200 and a != 'pump' else None, low=60)
    # women
    mh('ftee', 'female', 'female_casualsuit01', 'ftee', 850, top, puff=.002); mh('croptop', 'female', 'female_sportsuit01', 'crop', 650, top, puff=.002); mh('blouse', 'female', 'female_elegantsuit01', 'blouse', 1000, top, puff=.002)
    mh('fdbl', 'female', 'toigo_female_double-breasted_suit', 'fdbl', 1050, lambda i, s: 'top' if 3000 < s['n'] < 3300 else 'top2' if s['mid'][1] > 1.2 and s['n'] > 190 else None, alt='top2'); mh('fur', 'female', 'female_elegantsuit01', 'fur', 850, lambda i, s: 'acc' if s['mid'][1] > 1.08 else None, puff=lambda p: .022 + .012 * noise(p, 26, 2) - .012 * ease(.6, .68, np.abs(p[:, 0])), trim=lambda c: c[:, 1] > 1.06)
    mh('fjeans', 'female', 'female_casualsuit01', 'fjeans', 600, legs); mh('fshorts', 'female', 'female_casualsuit02', 'fshorts', 520, lambda i, s: 'pants' if s['n'] > 1000 and s['mid'][1] < 1.05 else None); mh('legging', 'female', 'female_sportsuit01', 'legging', 560, legs); mh('pencil', 'female', 'female_elegantsuit01', 'pencil', 360, lambda i, s: 'pants' if s['mid'][1] < .95 else None, fx=lambda p, W: drape(p, W, .98, 1), gone=True)
    mh('ftrous', 'female', 'toigo_female_double-breasted_suit', 'fdbl', 600, lambda i, s: 'pants' if s['n'] > 3300 else None)
    d = lambda i, s: 'acc' if s['n'] > 300 else None
    mh('cutout', 'female', 'toigo_cut_out_dress', 'cutout', 1100, d, fx=drape, gone=True); mh('midi', 'female', 'toigo_halter_dress_midi', 'midi', 950, d, fx=drape, gone=True); mh('gown', 'female', 'toigo_halter_dress_with_fluted_skirt', 'gown', 1000, d, trim=lambda c: c[:, 1] > .42, fx=drape, gone=True); mh('tiered', 'female', 'toigo_dress_with_tiered_skirt', 'tiered', 1150, d, trim=lambda c: c[:, 1] > .4, fx=drape, gone=True)
    def skirt(name, rows, ch, look, count, **k): sex = 'female'; pts, tri, uv, W, inn = loft(sex, rows, **k); p = pts['avg']; b = SEX[sex].avg.p; hid = under(SEX[sex], p, tri); hid = hid[(b[hid, 1] > rows[-1][0] + .06) & (b[hid, 1] < 1.0)]; out.append(Piece(name, sex, pts, tri, uv, ch, look, drape(p, W, 1.0, 1), count, gone=hid)) # legs that swing do not come through
    skirt('mini', [(1.02, .006, 0), (.97, .008, 0), (.92, .012, 0), (.86, .018, .01), (.8, .026, .03), (.74, .036, .05)], 'acc', 'cloth', 320); skirt('sarong', [(1.0, .008, 0), (.95, .012, 0), (.89, .016, 0), (.82, .02, .01), (.74, .024, .02), (.66, .028, .02), (.58, .03, .02)], 'acc', 'cloth', 380, a0=.5, a1=6.7, n=30, up=.16)
    cloth('bikini', 'female', lambda p: ((p[:, 1] > 1.2) & (p[:, 1] < 1.375 - .25 * np.maximum(np.abs(np.abs(p[:, 0]) - .085) - .02, 0)) & (np.abs(p[:, 0]) < .2) & ((p[:, 2] > .0) | (p[:, 1] < 1.27))) | ((p[:, 1] > .8) & (p[:, 1] < .985) & (np.abs(p[:, 0]) < .3) & (p[:, 1] > .8 + .35 * np.maximum(np.abs(p[:, 0]) - .06, 0))), .005, 'cloth', 'acc', 560, 5)
    cloth('kneeboot', 'female', lambda p: (p[:, 1] < .5) & (p[:, 1] > .03), lambda p: .008 + .006 * ease(.3, .48, p[:, 1]), 'shine', 'shoe', 420, 12)
    return settle(out + things())
def settle(out):
    """what is worn over something else stays outside of it all the way round the waist, on every body; a shirt that is tucked in stays inside"""
    by = {(p.sex, p.name): p for p in out}; Y0, DY, NA, SOFT = .84, .01, 72, .012
    def wall(sex, names, s):
        R = np.full((46, NA), -9.)
        for p in (by[sex, n] for n in names):
            v = p.pts[s][p.tri]; k = np.array([[a, b, 6 - a - b] for a in range(7) for b in range(7 - a)]) / 6; q = np.einsum('sc,tcd->tsd', k, v).reshape(-1, 3); q = q[(q[:, 1] > Y0) & (q[:, 1] < Y0 + 45 * DY) & (np.abs(q[:, 0]) < .3)]; np.maximum.at(R, (((q[:, 1] - Y0) / DY).astype(int), ((np.arctan2(q[:, 0], q[:, 2]) / (2 * np.pi) % 1) * NA).astype(int) % NA), np.hypot(q[:, 0], q[:, 2]))
        return np.maximum.reduce([R, np.roll(R, 1, 1), np.roll(R, -1, 1), np.r_[R[1:], R[-1:]], np.r_[R[:1], R[:-1]]])
    def fit(sex, names, over, gap, top=1.25, inside=False):
        for p in (by[sex, n] for n in names):
            net = Net(len(p.avg), p.tri)
            for s in p.pts:
                v = p.pts[s]; R = wall(sex, over, s); r = np.hypot(v[:, 0], v[:, 2]); i = np.clip(((v[:, 1] - Y0) / DY).astype(int), 0, 45); a = np.arctan2(v[:, 0], v[:, 2]) / (2 * np.pi) % 1 * NA - .5; j = np.floor(a).astype(int); f = a - j; w = R[i, j % NA] * (1 - f) + R[i, (j + 1) % NA] * f; ok = (v[:, 1] > Y0) & (v[:, 1] < top) & (np.abs(v[:, 0]) < .3) & (w > 0)
                d = np.where(ok, np.minimum(w - gap - r, 0) if inside else np.where(r - w - gap < SOFT, SOFT * np.exp(np.clip((r - w - gap) / SOFT - 1, -20, 0)) - (r - w - gap), 0), 0) # soft, so what lies over each other stays that way
                if not inside:
                    for _ in range(3): d = np.maximum(d, net.mean(d[:, None])[:, 0])
                k = (r + d) / np.maximum(r, 1e-6); p.pts[s] = np.stack([v[:, 0] * k, v[:, 1], v[:, 2] * k], 1)
            p.avg = p.pts['avg'] if 'avg' in p.pts else next(iter(p.pts.values()))
    fit('male', ['tee', 'teep', 'tees', 'longs', 'hoodie', 'shirt', 'loud', 'copshirt', 'tank'], ['jeans', 'trous', 'cargo', 'shorts'], .006, 1.06); fit('male', ['jack', 'suit', 'dbl', 'dinner'], ['jeans', 'trous', 'cargo'], .01, 1.06); fit('male', ['camojack'], ['camopants'], .01, 1.06); fit('male', ['rolled'], ['trous'], .02, 1.04, True)
    fit('male', ['cutv'], ['tee', 'teep', 'tank'], .008); fit('male', ['hivis', 'vest'], ['longs', 'shirt'], .008); fit('male', ['duty'], ['copshirt'], .002); fit('female', ['ftee', 'blouse'], ['fjeans', 'fshorts', 'pencil', 'legging'], .006, 1.06); fit('female', ['fdbl'], ['ftrous'], .01, 1.06)
    return out

def things():
    """hats, glasses, bags: made for every head"""
    out = []; M, F = SEX['male'], SEX['female']; head = lambda b: (b.P.eye['L'] + b.P.eye['R']) / 2
    def scalp(b, p, up=0): """how far along the head each point is above the line a hat sits on"""; q = p - head(b); return q[:, 1] - .052 - up + (q[:, 2] + .09) * -.13
    def crown(name, sex, up, off, look, ch, n, it=8, puff=None, line=None, **k):
        X = SEX[sex]; pts, tri, uv, W, inn = shell(sex, line or (lambda p: (scalp(X.avg, p, up) > 0) & (p[:, 1] > 1.5)), off, it, bodies=dict(avg=X.avg, **X.heads), first=k.pop('first', None))
        if puff:
            for s in pts: pts[s] = puff(pts[s], head(X.avg if s == 'avg' else X.heads[s]))
        W = np.zeros_like(W); W[:, BI['Head']] = 1; out.append(Piece(name, sex, pts, tri, uv, ch, look, W, n, kind='hat', **k)); return out[-1]
    def bits(name, sex, parts, look, ch, n, bone='Head', bodies=None, kind='hat', **k): X = SEX[sex]; pts, tri, uv, W, _ = solid(parts, bodies or dict(avg=X.avg, **X.heads), bone); out.append(Piece(name, sex, pts, tri, uv, ch, look, W, n, kind=kind, **k)); return out[-1]
    def bill(e, y, z, w, d, drop, up=0):
        """the peak of a cap: a curved tongue"""
        n, k = 9, 4; P = []
        for j in range(k):
            for i in range(n): a = (i / (n - 1) - .5) * np.pi; r = j / (k - 1); P.append([np.sin(a) * w, y - drop * r - .012 * (abs(np.sin(a)) ** 2) * (1 + r), z + np.cos(a) * (.035 + d * r) - .012])
        P = A(P) + [e[0], e[1], e[2]]; t = []; U = []
        for j in range(k - 1):
            for i in range(n - 1): a = j * n + i; t += [[a, a + n, a + 1], [a + 1, a + n, a + n + 1]]
        t = A(t); u = np.stack([np.tile(np.linspace(0, 1, n), k), np.repeat(np.linspace(1, 0, k), n)], 1); Q = P + [0, -.004, 0]; return [(P, t, u[t]), (Q, t[:, ::-1], u[t[:, ::-1]])]
    rnd = lambda k: lambda p, e: p + (p - (e + [0, .03, -.09])) * k * ease(e[1] + .03, e[1] + .1, p[:, 1])[:, None]
    for s in ('male', 'female'):
        crown('cap', s, -.017, .011, 'capcloth', 'hat', 170, 10); bits('capbill', s, lambda b: bill(head(b), .066, -.026, .08, .07, .024), 'plain', 'hat', 80)
        bits('shades', s, lambda b: glasses(head(b)), 'shine', 'eye', 150)
    crown('beanie', 'male', -.012, .013, 'knit', 'hat', 170, 14, puff=lambda p, e: p + A([0, .02, -.012]) * ease(e[1] + .07, e[1] + .13, p[:, 1])[:, None])
    e = head(M.avg); crown('helmet', 'male', 0, .026, 'plain', 'hat', 220, 14, line=lambda p: (p[:, 1] > e[1] + .046 - .085 * ease(e[2] - .035, e[2] - .07, p[:, 2])) & (p[:, 1] > 1.55), first=lambda q: q * [1, 1, 1] - np.maximum(np.abs(q) - [.077, 9, 9], 0) * np.sign(q)); bits('helmbits', 'male', lambda b: [box(head(b) + [0, .086, .024], (.16, .045, .03), n=10), box(head(b) + [.088, -.005, -.075], (.026, .075, .07)), box(head(b) + [-.088, -.005, -.075], (.026, .075, .07))], 'shine', 'eye', 200); q = out[-1]; q.ch = np.where(np.abs(q.avg[q.tri][:, :, 0].mean(1)) > .075, 'acc', 'eye')
    crown('hardhat', 'male', -.02, .022, 'plain', 'hat', 170, 22); bits('hardbrim', 'male', lambda b: brim(head(b) + [0, .06, -.085], .122, .15, .0, .018), 'plain', 'hat', 110)
    def peak(b): e = head(b) + [0, .07, -.085]; r = lambda y, x, z, n=16: (np.stack([np.sin(np.linspace(0, 2 * np.pi, n + 1)) * x, np.full(n + 1, y), np.cos(np.linspace(0, 2 * np.pi, n + 1)) * z], 1)); rows = [r(-.012, .086, .106), r(.03, .088, .11), r(.062, .118, .142), r(.076, .112, .136), r(.082, .05, .06), r(.083, .001, .001)]; P = np.concatenate(rows); P[:, 1] += .1 * P[:, 2] * (P[:, 1] > .04); n = 17; t = A([q for j in range(5) for i in range(16) for q in ([j * n + i, j * n + i + 1, (j + 1) * n + i], [j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i])]); u = np.stack([np.tile(np.linspace(0, 1, n), 6), np.repeat(np.linspace(0, 1, 6), n)], 1); return [(P + e, t, u[t])]
    bits('peak', 'male', peak, 'plain', 'hat', 190); bits('peakbill', 'male', lambda b: bill(head(b), .07, -.012, .08, .055, .03) + [ball(head(b) + [0, .118, .04], (.016, .02, .006), 8, 5)], 'shine', 'eye', 100)
    crown('bandana', 'male', .002, .008, 'cloth', 'acc', 150, 8); bits('knot', 'male', lambda b: [box(head(b) + [.012, .02, -.2], (.03, .07, .012), n=6, m=4), box(head(b) + [-.018, .012, -.2], (.026, .08, .012), n=6, m=4)], 'cloth', 'acc', 70)
    crown('band', 'male', 0, .007, 'cloth', 'acc', 120, 4, line=lambda p: (scalp(M.avg, p) > .002) & (scalp(M.avg, p) < .034) & (p[:, 1] > 1.5))
    X = M; e_, pts, tri, uv, c, W, dead = proxy('fedora01', dict(avg=M.avg, **M.heads), 'male', lambda i, s: 'hat'); out.append(Piece('fedora', 'male', pts, tri, uv, c, 'capcloth', W, 330, kind='hat'))
    bits('mohawk', 'male', lambda b: [tuple(ball(head(b) + [0, .1 + .07 * np.sin(a), -.09 + .1 * np.cos(a)], (.011, .062, .03), 6, 5)) for a in np.linspace(.35, 2.9, 7)], 'fur', 'hat', 260)
    bits('spikes', 'male', lambda b: [tuple(ball([s * (.1 + .03 * i), 1.478 - .006 * i, -.02], (.009, .03, .009), 5, 4)) for s in (1, -1) for i in range(4)] + [tube([[.066 * np.sin(a), 1.5, .066 * np.cos(a) - .012] for a in np.linspace(0, 2 * np.pi, 11)], .011, 5)], 'shine', 'metal', 200, bone='Chest', bodies=M.shapes, kind='wear')
    zf = lambda b, y, x=0, f=1: (b.p[:B.BODY][(np.abs(b.p[:B.BODY][:, 1] - y) < .03) & (np.abs(b.p[:B.BODY][:, 0] - x) < .04)][:, 2] * f).max() * f
    bits('pouches', 'male', lambda b: [box([x, 1.13, zf(b, 1.13) + .055], (.07, .11, .04)) for x in (-.085, 0, .085)] , 'cloth', 'acc', 220, bone='Torso', bodies=M.shapes, kind='wear')
    bits('duty', 'male', lambda b: belt(b, 1.0, .034, .055) + [box([-.185 - gut(b), .94, -.03], (.045, .15, .075)), box([.17 + gut(b), .98, -.02], (.04, .07, .07)), box([.1, .99, -zf(b, .99, .1, -1) * 1 - .02 if False else zf(b, .99, .1, -1) - .025], (.07, .08, .035))], 'shine', 'eye', 300, bone='Hips', bodies=M.shapes, kind='wear')
    bits('pack', 'male', lambda b: [box([0, 1.26, zf(b, 1.26, 0, -1) - .085], (.3, .42, .17), n=12), box([0, 1.16, zf(b, 1.26, 0, -1) - .17], (.22, .18, .06)), tube([[-.17, 1.5, zf(b, 1.26, 0, -1) - .1], [.17, 1.5, zf(b, 1.26, 0, -1) - .1]], .055, 8)] + [tube([[s * .1, 1.42, zf(b, 1.4, .1, -1) - .02], [s * .1, 1.485, -.02], [s * .1, 1.4, zf(b, 1.4, .1) + .012], [s * .105, 1.25, zf(b, 1.25, .1) + .016], [s * .15, 1.12, zf(b, 1.12, .12) - .02]], .02, 6, .4) for s in (1, -1)], 'cloth', 'acc', 420, bone='Torso', bodies=M.shapes, kind='wear')
    def apron(b):
        ys = [1.36, 1.28, 1.16, 1.02, .9, .76, .62]; hw = [.085, .11, .165, .19, .19, .19, .185]; P = []
        for y, w in zip(ys, hw):
            for i in range(7): x = (i / 3 - 1) * w; q = b.p[:B.BODY]; s = q[(np.abs(q[:, 1] - max(y, .8)) < .03) & (np.abs(q[:, 0] - x) < .05) & (np.abs(q[:, 0]) < .22)][:, 2]; P.append([x, y, (s.max() if len(s) else 0) + .034 - .25 * max(abs(x) - .1, 0) * (y > .95) + .05 * ease(.95, .7, y)])
        P = A(P); g = np.arange(49).reshape(7, 7); a, c, d, h = g[:-1, :-1].ravel(), g[:-1, 1:].ravel(), g[1:, 1:].ravel(), g[1:, :-1].ravel(); t = np.concatenate([np.stack([a, h, c], 1), np.stack([c, h, d], 1)]); u, v = np.meshgrid(np.linspace(0, 1, 7), np.linspace(1, 0, 7)); U = np.stack([u.ravel(), v.ravel()], 1); return [(P, t, U[t])] + [(q[0], q[1], q[2]) for q in [tube([[s * .08, 1.36, zf(b, 1.36, .08) + .022], [s * .085, 1.47, .02], [s * .06, 1.5, -.05]], .008, 5) for s in (1, -1)]]
    bits('apron', 'male', apron, 'cloth', 'acc', 150, bone=lambda p: drape(p, np.eye(len(BONES))[np.full(len(p), BI['Torso'])], 1.0, 1), bodies=M.shapes, kind='wear')
    def hood(b): e = b.p[:B.BODY]; z = zf(b, 1.44, 0, -1); r = [tuple(ball([0, 1.475, z + .012], (.115, .06, .062), 12, 8, fx=lambda q: q + A([0, 0, 1]) * (np.abs(q[:, 0:1]) / .115) ** 2 * .07))]; return r
    bits('hood', 'male', hood, 'cloth', 'top', 160, bone='Chest', bodies=M.shapes, kind='wear')
    e = head(M.avg); pts, tri, uv, W, _ = shell('male', lambda p: (p[:, 1] > e[1] - .2) & (np.abs(p[:, 0]) < .125) & ~((p[:, 2] > e[2] - .062) & (p[:, 1] < e[1] + .058) & (p[:, 1] > e[1] - .135) & (np.abs(p[:, 0]) < .09)), lambda p: .012 + .02 * ease(e[1] - .12, e[1], p[:, 1]) * ease(e[2] - .02, e[2] - .1, p[:, 2]), 18, bodies=dict(avg=M.avg, **M.heads), first=lambda q: q - np.maximum(np.abs(q) - [.08, 9, 9], 0) * np.sign(q) * (q[:, 1:2] > 1.53)); out.append(Piece('hoodup', 'male', pts, tri, uv, 'top', 'cloth', W, 300, kind='hat'))
    # an afro grows out of the scalp evenly
    for s, n, big in (('male', 'afro', .036), ('female', 'fafro', .055)):
        e = head(SEX[s].avg); far = lambda p, e=e: p[:, 1] - e[1] - np.interp(np.abs(np.arctan2(p[:, 0], p[:, 2] - e[2] + .085)), [0, .7, 1.0, 1.25, 1.6, 1.9, 2.4, np.pi], [.066, .06, .046, .02, .016, -.03, -.05, -.054])
        crown(n, s, 0, lambda p, big=big, far=far: .006 + big * ease(-.01, .05, far(p)) * (.85 + .3 * noise(p, 30, 5)), 'curls', 'hair', 420, 10, line=lambda p, far=far: (far(p) > 0) & (p[:, 1] > 1.5)); out[-1].kind = 'hair'
    # hers
    bits('hoops', 'female', lambda b: [tube([ear(b, s) + A([0, -.022 - .022 * np.cos(a) + .022 - .022, .022 * np.sin(a)]) for a in np.linspace(0, 2 * np.pi, 11)], .0028, 4) for s in (1, -1)], 'shine', 'metal', 130, low=0); bits('drops', 'female', lambda b: [tuple(ball(ear(b, s) + A([0, -.028, 0]), (.006, .02, .006), 6, 5)) for s in (1, -1)], 'shine', 'metal', 80, low=0)
    bits('bag', 'female', lambda b: [box([-.27, .9, .02], (.09, .16, .22), n=10), tube([[-.27, .97, .09], [-.255, 1.2, .05], [-.2, 1.44, 0], [-.255, 1.2, -.05], [-.27, .97, -.05]], .008, 5)], 'shine', 'hat', 240, bone='Hips', bodies=F.shapes, kind='wear')
    return out
def gut(b): q = b.p[:B.BODY]; s = q[(np.abs(q[:, 1] - 1.0) < .02) & (np.abs(q[:, 0]) < .3)]; return s[:, 0].max() - .165
def belt(b, y, off, h):
    from __main__ import hull
    q = b.p[:B.BODY]; s = q[(np.abs(q[:, 1] - y) < .03) & (np.abs(q[:, 0]) < .3)]; n = 20; c, a = hull(s[:, [0, 2]], n); u = np.stack([np.sin(a), np.cos(a)], 1); c = c + u * off; P = np.concatenate([np.stack([c[:, 0], np.full(n, y + d), c[:, 1]], 1) for d in (h / 2, -h / 2)]); t = A([q for i in range(n) for q in ([i, i + n, (i + 1) % n], [(i + 1) % n, i + n, (i + 1) % n + n])]); U = np.stack([np.tile(np.arange(n) / n, 2), np.repeat([1, 0], n)], 1); return [(P, t, U[t])]
def ear(b, s): q = b.p[:B.BODY]; h = q[q[:, 1] > b.P.eye['L'][1] - .06]; o = h[h[:, 0] * s > (h[:, 0] * s).max() * .93]; return o[o[:, 1].argmin()] + A([s * .002, 0, 0])
def brim(c, r0, r1, up, drop):
    n = 20; a = np.linspace(0, 2 * np.pi, n + 1); P = np.concatenate([np.stack([np.sin(a) * r * .84, np.full(n + 1, -drop * k), np.cos(a) * r * 1.02], 1) for r, k in ((r0 * .8, 0), (r1, .6), (r1, .85), (r0 * .8, .4))]) + c; t = A([q for j in range(3) for i in range(n) for q in ([j * (n + 1) + i, (j + 1) * (n + 1) + i, j * (n + 1) + i + 1], [j * (n + 1) + i + 1, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1])]); U = np.stack([np.tile(np.arange(n + 1) / n, 4), np.repeat(np.linspace(0, 1, 4), n + 1)], 1); return [(P, t, U[t])]
def glasses(e):
    r = []; n = 9; a = np.linspace(-1.15, 1.15, n)
    for s in (1, -1):
        # a lens that follows the face, thick enough to be seen from above
        c = e + A([s * .032, -.002, .022]); r.append(tuple(ball(c, (.03, .021, .008), 10, 5, fx=lambda q: q - A([0, 0, 1]) * (np.abs(q[:, 0:1] + s * .032) ** 2) * 2.6))); r.append(tube([e + A([s * .062, .004, .01]), e + A([s * .073, .002, -.03]), e + A([s * .077, -.004, -.09])], .0035, 5))
    r.append(tube([e + A([-.006, .003, .028]), e + A([.006, .003, .028])], .004, 5)); return r

def hairs():
    out = []; M, F = SEX['male'], SEX['female']
    def add(name, sex, src, n, puff=0, low=None):
        X = SEX[sex]; e, pts, tri, uv, c, W, dead = proxy(src, dict(avg=X.avg, **X.heads), sex, lambda i, s: 'hair')
        if puff:
            for s in pts: e_ = (X.avg if s == 'avg' else X.heads[s]).P.eye['L'] * [0, 1, 1]; d = pts[s] - (e_ + [0, .02, -.09]); d[:, 1] *= .4; pts[s] = pts[s] + d / np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6) * (puff * ease(e_[2] + .0, e_[2] - .06, pts[s][:, 2]))[:, None]
        p = pts['avg']; t = ease(1.5, 1.42, p[:, 1])[:, None]; H = np.zeros_like(W); H[:, BI['Head']] = 1; K = np.zeros_like(W); K[:, BI['Neck']] = .4; K[:, BI['Chest']] = .6; W = H * (1 - t) + K * t; out.append(Piece(name, sex, pts, tri, uv, c, 'h_' + src, W, n, kind='hair', low=low))
    for a, s, n in (('short01', 'short01', 640), ('short02', 'short02', 520), ('short03', 'short03', 480), ('short04', 'short04', 460), ('swept', 'culturalibre_hair_02', 620)): add(a, 'male', s, n)
    for a, s, n, *more_ in (('long', 'long01', 660), ('pony', 'ponytail01', 640), ('bun', 'rehmanpolanski_hair_bun_brown', 600), ('bobcut', 'toigo_inverted_bob', 620), ('curl', 'toigo_curled_under_bob', 620), ('big', 'long01', 660, .034), ('bob', 'bob02', 640), ('crop', 'short01', 640), ('braid', 'braid01', 1250)): add(a, 'female', s, n, *more_)
    return out
