export const title = 'Controls: real fingers on a real clock';
export const phone = { live: true };
export const weight = 3;

/** touches go through the browser, like a thumb would. Drawing is off so that the clock keeps up */
const hands = async (t) => {
  t.cdp ||= await t.page.context().newCDPSession(t.page); const S = (ms) => t.page.waitForTimeout(ms), send = (type, pts) => t.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([id, x, y]) => ({ id, x, y })) });
  const xy = (what) => t.page.evaluate(`(() => { const o = ${what}, G = window.G, v = G.gfx.camera.position.clone().set(o.x, (o.y || 0) + (o.g ?? 1), o.z).project(G.gfx.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; })()`);
  return { S, down: (...p) => send('touchStart', p), move: (...p) => send('touchMove', p), up: (...p) => send('touchEnd', p), xy, async tap(x, y) { await send('touchStart', [[1, x, y]]); await S(60); await send('touchEnd', []); }, center: (q) => t.page.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, q) };
};
const scene = (t, o = {}) => t.game(async (T, o) => { await T.fresh({ x: -10, z: -12, guns: { pistol: 500 }, w: 'pistol', nocops: true, ...o }); T.G.gfx.render = () => {}; return 1; }, o);
const val = (t, fn) => t.game(fn);

export default {
  async 'tap a stranger to walk up, tap again to hit them'(t) {
    const H = await hands(t); await scene(t, { guns: {}, w: 'fists' }); await val(t, (T) => { window.a = T.s.addPed({ x: T.P.x - 2.2, z: T.P.z - 4.2, state: 'idle', t: 99, hp: 40 }); }); await H.S(200); await H.tap(...await H.xy('window.a')); await H.S(1900); const r = await val(t, (T) => ({ d: T.dist(window.a), b: T.buttons(), hp: window.a.hp })); await H.tap(...await H.xy('window.a')); await H.S(1500); const h = await val(t, () => window.a.hp);
    t.less(r.d, 2.6, 'walked over'); t.eq(r.hp, 40, 'and did not hit them'); t.ok(r.b.includes('Rob'), 'Rob is there'); t.less(h, 40, 'the second tap hits');
  },
  async 'tap a car to get in, tap the ground to walk there'(t) {
    const H = await hands(t); await scene(t); await val(t, (T) => { window.k = T.s.addCar('sedan', T.P.x - 2.4, T.P.z - 4.2, 0.4, { role: 'left' }); }); await H.S(250); await H.tap(...await H.xy('window.k')); await H.S(2600); const car = await val(t, (T) => T.P.car === window.k);
    await scene(t); const p = await val(t, (T) => { window.g = { x: T.P.x + 3, z: T.P.z + 3, g: 0 }; return 1; }); await H.S(100); await H.tap(...await H.xy('window.g')); await H.S(1700); const d = await val(t, (T) => T.dist(window.g)); t.ok(p && car, 'driving'); t.less(d, 0.9, 'right where the finger was');
  },
  async 'flick to roll, in the direction of the flick'(t) {
    const H = await hands(t); await scene(t); await H.down([1, 150, 500]); await H.S(20); await H.move([1, 190, 500]); await H.S(20); await H.move([1, 240, 500]); await H.S(20); await H.up(); await H.S(60); const r = await val(t, (T) => ({ roll: T.P.roll, h: T.P.h })); t.more(r.roll, 0, 'rolling'); t.less(Math.abs(r.h - Math.PI * 0.75), 0.25, 'to the right of the screen');
  },
  async 'the stick starts anywhere, a second finger aims and fires'(t) {
    const H = await hands(t); await scene(t, { ctl: 'simple' }); await H.down([1, 90, 600]); await H.S(40); await H.move([1, 90, 540]); await H.S(300); const m = await val(t, (T) => ({ mag: T.G.input.I.mag, v: Math.hypot(T.P.vx, T.P.vz) })); await H.down([1, 90, 540], [2, 300, 420]); await H.S(120); await H.move([1, 90, 540], [2, 340, 420]); for (let i = 0; i < 40 && !(await val(t, (T) => T.G.input.I.fire && T.P.guns.pistol < 500)); i++) await H.S(100); const a = await val(t, (T) => ({ aim: T.G.input.I.aimAng, fire: T.G.input.I.fire, ammo: T.P.guns.pistol, mag: T.G.input.I.mag })); await H.move([1, 90, 540], [2, 300, 370]); await H.S(250); const b = await val(t, (T) => T.G.input.I.aimAng); await H.up([2, 300, 370]); await H.S(200); const e = await val(t, (T) => ({ fire: T.G.input.I.fire, mag: T.G.input.I.mag })); await H.up(); await H.S(100);
    t.more(m.mag, 0.8, 'full stick'); t.more(m.v, 4, 'running'); t.ok(a.fire && a.ammo < 500, 'firing'); t.more(a.mag, 0.8, 'while still running'); t.more(Math.abs(b - a.aim), 1, 'the aim follows the finger'); t.ok(!e.fire && e.mag > 0.8, 'letting go stops the gun, not the legs');
  },
  async 'tap a stranger: walk up, point, shoot, one tap each, and it stops when they are down'(t) {
    const H = await hands(t); await scene(t); await val(t, (T) => { window.a = T.s.addPed({ x: T.P.x - 1.4, z: T.P.z - 4.4, state: 'idle', t: 99, hp: 60 }); window.a.nerve = 'freeze'; }); await H.S(300); const look = () => val(t, (T) => ({ hp: window.a.hp, d: T.dist(window.a), on: T.P.point === window.a, hunt: T.G.hunt === window.a, b: T.buttons() })), tap = async (ms) => { await H.tap(...await H.xy('window.a')); await H.S(ms); return look(); };
    const one = await tap(1900), two = await tap(1200), three = await tap(700); await val(t, async (T) => { window.a.hp = 5; await T.until(() => window.a.lame || window.a.dead, 5); await T.run(2); }); const end = await val(t, (T) => [window.a.lame || window.a.dead, T.G.hunt]);
    t.less(one.d, 2.4, 'first tap: walk up'); t.eq([one.hp, one.on], [60, false], 'nothing else'); t.eq([two.hp, two.on, two.hunt], [60, true, false], 'second tap: the gun points, nobody is shot'); t.less(three.hp, 60, 'third tap: shots'); t.ok(end[0], 'down'); t.eq(end[1], null, 'and it stops there');
  },
  async 'one tap on Fire points at a stranger, a second one shoots; hands off nothing fires, and a tap on an enemy finishes the job'(t) {
    const H = await hands(t); await scene(t); await val(t, (T) => { window.a = T.s.addPed({ x: T.P.x - 1, z: T.P.z - 4.5, state: 'idle', t: 99, hp: 60 }); }); await H.S(300); await H.tap(...await H.center('#btns .fire')); await H.S(500); const aim = await val(t, (T) => [window.a.hp, T.P.point === window.a]); await H.tap(...await H.center('#btns .fire')); await H.S(700); const one = await val(t, () => window.a.hp);
    await scene(t, { god: true, guns: { smg: 200, shotgun: 30, pistol: 30 } }); await val(t, (T) => { for (let i = 0; i < 3; i++) T.foe({ d: 6, a: i * 2, hp: 40 }); }); const sum = () => val(t, (T) => T.P.guns.smg + T.P.guns.shotgun + T.P.guns.pistol); await H.S(2000); const idle = await sum(); const more = () => val(t, (T) => { window.a = T.s.peds.find((p) => p.role === 'gang' && !p.dead && !p.lame && !p.rout && !p.quit && !p.out); return !!window.a; }); let taps = 0; while (taps < 14 && await more()) { taps++; await H.tap(...await H.xy('window.a')); await H.S(900); } const left = (await more()) ? 1 : 0; t.eq(aim, [60, true], 'one tap only points'); t.less(one, 60, 'the second one shoots'); t.eq(idle, 260, 'hands off, not one shot'); t.eq(left, 0, 'all three down'); t.less(taps, 14, 'one tap each, or a few'); t.note(`${taps} taps for three gunmen`);
  },
  async 'hold a spot to throw, let go and it lands there'(t) {
    const H = await hands(t); await scene(t, { god: true, save: { story: 4, toss: { nade: 2, fire: 0, k: 'nade' } } }); await val(t, (T) => { window.a = T.foe({ d: 8, a: 3.9, hp: 60, w: 'fists' }); window.a.stun = 9; }); await H.S(200); const q = await H.xy('window.a'); await H.down([1, ...q]); await H.S(520); const s = await val(t, (T) => !!T.G.toss.show); await H.up(); await H.S(2200); const r = await val(t, (T) => ({ n: T.G.toss.have.nade, hp: window.a.hp, dead: window.a.dead })); t.ok(s, 'the landing spot shows'); t.eq(r.n, 1, 'one thrown'); t.ok(r.dead || r.hp < 60, 'on target');
  },
  async 'left-handed and Full layouts keep every button on screen'(t) {
    const r = await val(t, async (T) => { const o = {}; for (const [k, ctl, left] of [['simple', 'simple', 0], ['left', 'simple', 1], ['full', 'full', 0], ['fullleft', 'full', 1]]) { await T.fresh({ ctl, guns: { smg: 90, pistol: 9 }, w: 'smg', nocops: true }); T.G.save.set.left = !!left; document.querySelector('#hud').classList.toggle('left', !!left); T.s.rage = 1; T.s.addCar('sedan', T.P.x + 2.4, T.P.z, 0, { role: 'left' }); await T.run(0.3); const R = [...document.querySelectorAll('#btns button')].map((b) => [b.textContent, b.getBoundingClientRect()]); o[k] = { n: R.length, off: R.filter(([, q]) => q.left < 0 || q.right > innerWidth || q.bottom > innerHeight || q.top < 0).map(([n]) => n), side: R.every(([, q]) => (q.left + q.right) / 2 < innerWidth * 0.66) }; } document.querySelector('#hud').classList.remove('left'); return o; });
    for (const k in r) { t.eq(r[k].off, [], `${k}: all on screen`); t.more(r[k].n, 1, `${k}: buttons`); } t.ok(r.left.side && r.fullleft.side, 'mirrored for the left hand');
  },
};
