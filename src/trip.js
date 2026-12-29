// What Jelly and Toad do to the city. A trip walks through worlds: each one rolls out from under your feet in a ring, gives the
// place other colours, puts things in the street that are not there, and helps you in its own way. Nothing spins, sways or
// blurs, your feet and your aim stay yours, and nothing here is solid. The colours are a few lines in the last shader pass and
// the things are a handful of instanced meshes that only exist while you are on it.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import * as City from './city.js';
import { patch } from './gfx.js';
import { clamp, damp, dist, d2, rnd, TAU, LENS, FLAT, reach } from './util.js';
import { speak } from './moment.js';

/** pal: dark, middle, light. k: how much of the real colour goes. edge: ink lines. flat: steps of colour. spin: how far the
 *  colours wander. on: what it does for you. heads: what people wear instead of a face. grow: what comes out of the pavement.
 *  swim: what drifts past. gold: what the gold things look like */
export const WORLDS = {
  zoo: { n: 'Everybody is an animal', s: 'Hits half again as hard', pal: [0x0c3a24, 0x58c04a, 0xfff6a0], k: 0.8, spin: 0.05, on: { dmg: 1.5 }, heads: ['bear', 'bunny', 'cat', 'pig', 'shark'], grow: ['flower', 'shroom'], swim: ['moth', 18] },
  ducks: { n: 'Rubber duck rush hour', s: 'Endless nitro, soft crashes', pal: [0x1c3aa8, 0x38b8f8, 0xfffbe0], k: 0.8, spin: 0.03, on: { nitro: 1, soft: 0.25, move: 1.15 }, heads: ['duck'], cars: true, bubbles: 1 },
  sea: { n: 'The street is under water', s: 'You swim, everybody else wades', pal: [0x04286a, 0x10a8b8, 0xc8fff0], k: 0.85, spin: 0.03, on: { hop: 2, move: 1.2, world: 0.75 }, heads: ['snork'], lift: 0.22, grow: ['weed'], swim: ['fish', 34], big: 'whale', bubbles: 1 },
  candy: { n: 'Everything is candy', s: 'You heal fast', pal: [0x9a2a9a, 0xff80d0, 0xfff8d8], k: 0.85, spin: 0.09, on: { heal: 6 }, heads: ['pop'], grow: ['lolly', 'cane', 'drop'], blood: 0xff4ac0 },
  toon: { n: "You're in a comic book", s: 'Every hit lands harder', pal: [0x4c48a8, 0x7cc4f4, 0xfff8d0], k: 0.62, spin: 0, edge: 1, flat: 1, on: { dmg: 1.35, hurt: 0.8 }, words: true },
  eyes: { n: 'The city is watching', s: 'It watches your back. Hits hurt less', pal: [0x2c0f70, 0x9a50f0, 0xfff2dc], k: 0.85, spin: 0.07, on: { hurt: 0.55 }, heads: ['eye'], grow: ['stalk'], walls: true },
  moon: { n: 'Downtown on the moon', s: 'Your punches send people flying', pal: [0x08091a, 0x7a82a0, 0xf4f6ff], k: 0.92, spin: 0, on: { hop: 2, soft: 0.25, dmg: 1.2 }, heads: ['helmet'], lift: 0.5, grow: ['crater', 'flag'], swim: ['planet', 10], fling: 1 },
};
/** what the gold things turn out to have been */
const WERE = ['wallets', 'watches', 'car radios', 'tip jars', 'wedding rings', 'phones', "other people's packages", 'parking coins', 'gold teeth', 'poker chips'];
export const LINES = {
  zoo: ['Did you just scratch me behind the ear?', 'Stop calling my husband a bear.', "Why'd you say 'good boy'? I'm an accountant.", "Quit staring at my nose. It's a normal nose.", "I don't want a carrot. Go away."],
  ducks: ["That's my car. Why are you feeding it bread?", 'Did you just quack at me?', "It's a taxi, man. You can't pet it.", 'What big duck? Where do you see a duck?'],
  sea: ['Why are you holding your breath?', "You're swimming. On the sidewalk. Get up.", "There's no whale. That's a bus.", "It's not flooded, buddy. You're just high."],
  candy: ['Did you just lick that wall?', "That's a stop sign. It's not cherry.", "Don't bite my hat. It's felt.", 'Get your tongue off my car.'],
  toon: ['Why are you narrating yourself?', 'Did you just yell POW at me?', 'Who are you winking at? Nobody\'s there.', "Nobody's getting 'foiled'. Go home."],
  eyes: ["Stop waving at the bank. It can't see you.", "Nobody was watching you. We are now.", 'Why are you whispering to that building?', "You can blink. It's not a contest."],
  moon: ['Why are you walking in slow motion?', "That's a parking meter, astronaut.", "Who's Houston? Who are you talking to?", "There's plenty of air, man. Breathe."],
  sober: ["That's a mailbox. You're hugging a mailbox.", 'Do you want me to call somebody?', 'Why are you walking like that?', 'Whatever you took, I want some.', 'Are you okay? You just saluted a bus.', "Somebody's having a great Tuesday.", 'Stop petting my car.', "You've been smelling that wall for a while."],
  hi: ["You licked me, so now you're stuck with me.", "Hi. I'm the toad. You're very, very high."],
  toad: ['Nobody else can see me, so stop pointing.', "Grab the gold ones. They're real money.", "You're arguing with a toad. How's your week?", "Drink water. You won't, but drink water.", 'Those are people. Be nice to the people.', 'Last guy who licked me bought a boat.', "I'm not real, and I'm still a good listener.", 'Relax. It wears off. It always wears off.', "Don't text anybody. Trust me on that one."],
  bye: ["It's wearing off. Drink some water.", "That's my time. Call your mother.", "You're coming down. Eat something."],
  back: ['Were you talking to that hydrant?', 'You okay now? You scared my dog.', 'Is it over? Can I have my hat back?', "I filmed all of it. It's very good."],
};
const IDS = Object.keys(WORLDS), C = new THREE.Color(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');

/* ---------- shapes, all from round and square things ---------- */
const part = (g, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g; g.scale(sx, sy, sz); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); C.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const ball = (r, d = 10) => new THREE.SphereGeometry(r, d, Math.max(5, d - 3)), tube = (a, b, h, n = 9) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), box = (w, h, d) => new THREE.BoxGeometry(w, h, d), ring = (r, t) => new THREE.TorusGeometry(r, t, 6, 16);
const eyes = (x, y, z, r = 0.05, w = r) => [1, -1].flatMap((s) => [part(ball(r, 7), 0xffffff, s * x, y, z), part(ball(r * 0.6, 6), 0x101014, s * x, y, z + w * 0.62)]);
const star = () => { const P = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? 0.2 : 0.46; P[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const g = new THREE.ExtrudeGeometry(P, { depth: 0.14, bevelEnabled: false }); g.translate(0, 0, -0.07); return g; };
// they look up a little, because that is where you are
const UP = 0.85, eyeball = (r) => [part(ball(r, 16), 0xfdf6ec), part(new THREE.SphereGeometry(r * 1.012, 14, 5, 0, TAU, 0, 0.7), 0xff5a1a, 0, 0, 0, 1, 1, 1, UP), part(new THREE.SphereGeometry(r * 1.026, 10, 4, 0, TAU, 0, 0.34), 0x08080c, 0, 0, 0, 1, 1, 1, UP)];
// heads sit where a head is: 1.7 m up, face towards +z
const Y = 1.74, HEADS = {
  bear: () => [part(ball(0.25, 12), 0x7a4a2a, 0, Y, 0), part(ball(0.13), 0xc89a6a, 0, Y - 0.06, 0.2), part(ball(0.045, 6), 0x141010, 0, Y - 0.01, 0.32), ...[1, -1].map((s) => part(ball(0.09), 0x5a3418, s * 0.19, Y + 0.2, -0.02)), ...eyes(0.1, Y + 0.07, 0.2, 0.035)],
  bunny: () => [part(ball(0.22, 12), 0xf6f0f4, 0, Y, 0), ...[1, -1].flatMap((s) => [part(ball(0.075), 0xf6f0f4, s * 0.09, Y + 0.43, -0.03, 1, 3.6, 0.7), part(ball(0.045), 0xff9ab8, s * 0.09, Y + 0.43, 0.015, 1, 4.4, 0.5)]), part(ball(0.035, 6), 0xff6a90, 0, Y - 0.02, 0.22), part(box(0.07, 0.07, 0.02), 0xffffff, 0, Y - 0.13, 0.2), ...eyes(0.09, Y + 0.06, 0.18, 0.04)],
  cat: () => [part(ball(0.23, 12), 0xf08a2a, 0, Y, 0), ...[1, -1].flatMap((s) => [part(cone(0.1, 0.2, 4), 0xf08a2a, s * 0.14, Y + 0.25, 0), part(box(0.2, 0.012, 0.012), 0xffffff, s * 0.2, Y - 0.07, 0.19, 1, 1, 1, 0, 0, s * 0.12), part(box(0.2, 0.012, 0.012), 0xffffff, s * 0.2, Y - 0.03, 0.19, 1, 1, 1, 0, 0, -s * 0.12)]), part(ball(0.11), 0xfff0d8, 0, Y - 0.08, 0.15), part(ball(0.03, 6), 0xff6a80, 0, Y - 0.02, 0.25), ...eyes(0.095, Y + 0.06, 0.18, 0.05)],
  pig: () => [part(ball(0.25, 12), 0xffa0b4, 0, Y, 0), part(tube(0.1, 0.11, 0.12, 12), 0xff7a96, 0, Y - 0.03, 0.27, 1, 1, 0.85, Math.PI / 2), ...[1, -1].flatMap((s) => [part(ball(0.024, 5), 0x8a2a40, s * 0.04, Y - 0.03, 0.33), part(cone(0.09, 0.17, 4), 0xff88a4, s * 0.18, Y + 0.2, 0.03, 1, 1, 0.5, 0.4, 0, -s * 0.5)]), ...eyes(0.11, Y + 0.09, 0.19, 0.035)],
  shark: () => [part(ball(0.24, 12), 0x6a8298, 0, Y, 0.06, 0.9, 0.85, 1.6), part(ball(0.2, 10), 0xf0f4f6, 0, Y - 0.07, 0.1, 0.85, 0.7, 1.5), part(cone(0.13, 0.3, 4), 0x566c80, 0, Y + 0.28, -0.05, 0.4, 1, 1, -0.4), ...[-2, -1, 0, 1, 2].map((i) => part(cone(0.03, 0.08, 4), 0xffffff, i * 0.06, Y - 0.1, 0.36 - Math.abs(i) * 0.03, 1, 1, 1, Math.PI)), ...eyes(0.15, Y + 0.05, 0.25, 0.035)],
  duck: () => [part(ball(0.24, 12), 0xffd21a, 0, Y, 0), part(ball(0.12), 0xff7a1a, 0, Y - 0.04, 0.27, 1, 0.38, 1.1), part(ball(0.07, 7), 0xffd21a, 0, Y + 0.26, -0.03, 0.6, 1, 1.3), ...eyes(0.1, Y + 0.08, 0.19, 0.045)],
  snork: () => [part(box(0.34, 0.17, 0.12), 0x18242c, 0, Y + 0.02, 0.17), part(box(0.29, 0.12, 0.04), 0x9af4ff, 0, Y + 0.02, 0.225), part(tube(0.028, 0.028, 0.55, 7), 0xff5a2a, 0.22, Y + 0.18, 0.06), part(tube(0.034, 0.034, 0.1, 7), 0xffe03a, 0.22, Y + 0.45, 0.06)],
  pop: () => [part(tube(0.31, 0.31, 0.12, 22), 0xff5aa8, 0, Y + 0.02, 0, 1, 1, 1, Math.PI / 2), ...[0.26, 0.18, 0.1].map((r, i) => part(ring(r, 0.036), [0xfff6fa, 0x5ad8ff, 0xfff6fa][i], 0, Y + 0.02, 0.045)), part(ball(0.055, 7), 0xffe03a, 0, Y + 0.02, 0.07)],
  eye: () => eyeball(0.29).map((g) => { g.translate(0, Y + 0.03, 0); return g; }),
  helmet: () => [part(ball(0.29, 14), 0xf4f5f8, 0, Y, 0), part(new THREE.SphereGeometry(0.262, 14, 10), 0xe8a020, 0, Y + 0.02, 0.07, 0.86, 0.74, 0.98), part(tube(0.012, 0.012, 0.22, 5), 0x9aa0a8, 0.2, Y + 0.34, -0.04), part(ball(0.032, 6), 0xff3a2a, 0.2, Y + 0.46, -0.04), part(box(0.34, 0.4, 0.17), 0xd8dade, 0, 1.33, -0.23)],
};
const THINGS = {
  flower: () => [part(tube(0.05, 0.07, 1.7, 6), 0x2f9a3a, 0, 0.85, 0), ...[0, 1, 2, 3, 4, 5].map((i) => part(ball(0.3, 8), 0xff5aa0, Math.sin(i / 6 * TAU) * 0.42, 1.78, Math.cos(i / 6 * TAU) * 0.42, 1, 0.3, 1)), part(ball(0.26, 9), 0xffd83a, 0, 1.84, 0, 1, 0.6, 1), part(ball(0.3, 7), 0x3ab04a, 0.3, 0.5, 0, 1.3, 0.16, 0.6, 0, 0, 0.5)],
  shroom: () => [part(tube(0.16, 0.22, 0.8, 10), 0xfff0dc, 0, 0.4, 0), part(new THREE.SphereGeometry(0.62, 14, 7, 0, TAU, 0, Math.PI / 2), 0xe8322a, 0, 0.74, 0, 1, 0.85, 1), part(new THREE.CircleGeometry(0.62, 14), 0xffe0c8, 0, 0.75, 0, 1, 1, 1, Math.PI / 2), ...[[0, 0.52, 0], [0.34, 0.38, 0.12], [-0.28, 0.4, 0.22], [0.05, 0.36, -0.4], [-0.3, 0.36, -0.22]].map(([x, y, z]) => part(ball(0.11, 7), 0xffffff, x, 0.74 + y * 0.92, z, 1, 0.6, 1))],
  weed: () => [0, 1, 2].flatMap((k) => [0, 1, 2, 3].map((i) => part(ball(0.2, 7), k ? 0x2fae6a : 0x1f8a7a, Math.sin(k * 2.1) * 0.3 + Math.sin(i * 1.4 + k) * 0.12, 0.3 + i * 0.52, Math.cos(k * 2.1) * 0.3, 0.55, 1.7, 0.35, 0, k, Math.sin(i * 1.4 + k) * 0.3))),
  lolly: () => [part(tube(0.045, 0.045, 1.9, 7), 0xffffff, 0, 0.95, 0), part(tube(0.62, 0.62, 0.17, 26), 0xffffff, 0, 2.25, 0, 1, 1, 1, Math.PI / 2, Math.PI / 4), ...[0.5, 0.33, 0.16].map((r, i) => part(ring(r, 0.075), [0xff3a6a, 0x5ad8ff, 0xffd23a][i], 0, 2.25, 0, 1, 1, 2, 0, Math.PI / 4))],
  cane: () => [...[0, 1, 2, 3, 4, 5].map((i) => part(tube(0.09, 0.09, 0.26, 9), i % 2 ? 0xffffff : 0xe8323a, 0, 0.13 + i * 0.26, 0)), ...[0, 1, 2, 3, 4].map((i) => { const a = i / 4 * Math.PI; return part(ball(0.1, 8), i % 2 ? 0xe8323a : 0xffffff, 0.27 - Math.cos(a) * 0.27, 1.58 + Math.sin(a) * 0.27, 0); })],
  drop: () => [part(new THREE.SphereGeometry(0.5, 14, 7, 0, TAU, 0, Math.PI / 2), 0xffffff, 0, 0, 0, 1, 1.25, 1)],
  stalk: () => [part(tube(0.05, 0.1, 1.5, 7), 0x8a2a7a, 0, 0.75, 0), ...eyeball(0.36).map((g) => { g.translate(0, 1.75, 0); return g; })],
  crater: () => [part(ring(1, 0.17), 0xb0b4c0, 0, 0.02, 0, 1, 1, 0.8, Math.PI / 2), part(new THREE.CircleGeometry(0.95, 20), 0x4a4e5c, 0, 0.05, 0, 1, 1, 1, -Math.PI / 2)],
  flag: () => [part(tube(0.03, 0.03, 2.1, 6), 0xe0e2e8, 0, 1.05, 0), part(box(0.95, 0.6, 0.03), 0xff5a3a, 0.49, 1.78, 0), part(ball(0.13, 8), 0xffffff, 0.49, 1.78, 0, 1, 1, 0.3)],
  moth: () => [part(ball(0.06, 6), 0x2a1a10, 0, 0, 0, 0.6, 0.6, 2.6), ...[1, -1].flatMap((s) => [part(ball(0.2, 7), 0xffffff, s * 0.2, 0.05, 0.07, 1, 0.08, 0.95, 0, 0, s * 0.45), part(ball(0.14, 7), 0xffffff, s * 0.15, 0.03, -0.14, 1, 0.08, 0.9, 0, 0, s * 0.45)])],
  fish: () => [part(ball(0.24, 9), 0xffffff, 0, 0, 0, 0.5, 0.85, 1.35), part(cone(0.2, 0.26, 4), 0xffffff, 0, 0, -0.42, 0.25, 1, 1, Math.PI / 2), part(cone(0.1, 0.18, 4), 0xffffff, 0, 0.23, -0.02, 0.3, 1, 1.2, -0.5), ...eyes(0.09, 0.05, 0.19, 0.05, 0.02)],
  whale: () => [part(ball(1.5, 16), 0x3a5a86, 0, 0, 0, 0.92, 0.8, 2.3), part(ball(1.36, 14), 0xdfeaf2, 0, -0.32, 0.25, 0.9, 0.72, 2.2), part(cone(0.7, 1.7, 7), 0x3a5a86, 0, 0.25, -3.6, 0.9, 1, 0.6, -Math.PI / 2 + 0.2), ...[1, -1].flatMap((s) => [part(ball(0.8, 9), 0x35527a, s * 0.75, 0.5, -4.35, 1.1, 0.18, 0.7, 0, s * 0.5), part(ball(0.7, 9), 0x35527a, s * 1.55, -0.4, 1, 1.2, 0.16, 0.6, 0, -s * 0.5, -s * 0.35), part(ball(0.13, 7), 0xffffff, s * 1.16, 0.12, 2.2), part(ball(0.08, 6), 0x0a0a10, s * 1.25, 0.12, 2.25)]), part(tube(0.16, 0.05, 0.7, 7), 0xc8f4ff, 0, 1.45, 1.4)],
  planet: () => [part(ball(0.42, 14), 0xffffff), part(ring(0.7, 0.055), 0xffe8c0, 0, 0, 0, 1, 1, 0.5, 1.25, 0.3)],
  car: () => [part(ball(1, 16), 0xffd21a, 0, 0.72, -0.05, 0.92, 0.66, 1.42), part(cone(0.6, 1.1, 9), 0xffd21a, 0, 1.12, -1.35, 0.9, 1, 0.6, -0.95), part(ball(0.62, 14), 0xffd21a, 0, 1.62, 0.72), part(ball(0.3, 9), 0xff7a1a, 0, 1.52, 1.38, 1.05, 0.36, 1.1), ...[1, -1].map((s) => part(ball(0.52, 9), 0xf0bc10, s * 0.82, 0.9, -0.2, 0.3, 0.62, 1.15, 0, 0, -s * 0.25)), ...eyes(0.27, 1.8, 1.16, 0.12, 0.1)],
  cap: () => [part(tube(0.42, 0.46, 0.2, 14), 0x1c2f66, 0, 2.2, 0.66), part(tube(0.56, 0.46, 0.16, 14), 0x1c2f66, 0, 2.36, 0.66), part(ball(0.3, 8), 0x0e1836, 0, 2.12, 1.02, 1.1, 0.2, 0.9), part(ball(0.1, 7), 0xffd23a, 0, 2.3, 1.16, 1, 1, 0.4)],
  gold: () => [part(star(), 0xffffff)],
  toad: () => [part(ball(0.62, 14), 0x5f9a3a, 0, 0.5, -0.05, 1.05, 0.72, 1.05), part(ball(0.5, 12), 0xd8d08a, 0, 0.42, 0.18, 1, 0.68, 0.95), part(ball(0.44, 12), 0x5f9a3a, 0, 0.86, 0.3, 1.2, 0.62, 0.9), part(box(0.72, 0.03, 0.04), 0x2a3a14, 0, 0.8, 0.68), ...[1, -1].flatMap((s) => [part(ball(0.17, 9), 0x6fae44, s * 0.27, 1.16, 0.34), part(ball(0.13, 9), 0xffd23a, s * 0.28, 1.18, 0.43), part(ball(0.07, 6), 0x0c0c08, s * 0.28, 1.18, 0.525, 1.5, 0.7, 0.5), part(ball(0.28, 8), 0x528a32, s * 0.62, 0.26, -0.2, 0.7, 0.9, 1.3), part(ball(0.13, 7), 0x528a32, s * 0.5, 0.09, 0.42, 1.2, 0.5, 1.5), part(ball(0.06, 6), 0x3f6a22, s * 0.3, 0.92, -0.35)]), part(tube(0.24, 0.27, 0.05, 14), 0x15121a, 0, 1.2, 0.12), part(tube(0.17, 0.18, 0.3, 14), 0x15121a, 0, 1.35, 0.12)],
};
/** how many of each fit at once */
const CAP = { moth: 18, fish: 34, planet: 10, whale: 1, toad: 1, gold: 8, car: 40, cap: 12, wall: 34, flower: 16, shroom: 16, weed: 24, lolly: 12, cane: 12, drop: 14, stalk: 20, crater: 12, flag: 6 }, STILL = ['weed', 'lolly', 'cane', 'drop', 'stalk', 'crater', 'flag', 'wall'], TALL = ['lolly', 'cane', 'stalk', 'flower', 'flag'], HUES = { fish: [0xff8a2a, 0xffe03a, 0xff4a7a, 0x9af0ff, 0xb48aff], moth: [0xff7ac8, 0xffd23a, 0x6ad8ff, 0xffffff], planet: [0xff9a5a, 0x8ad0ff, 0xd8b0ff, 0xf0e0a0, 0xff6a6a], drop: [0xff4a7a, 0x5ad87a, 0xffc82a, 0x9a6aff, 0x4ac8ff], flower: [0xffffff, 0xffc0ff, 0xc0e8ff], shroom: [0xffffff, 0xd8b0ff, 0xb0ffd8] };

export class Trip {
  constructor(G) { this.G = G; this.L = {}; this.order = []; this.u = G.gfx.mFinal.uniforms; this.pal = [0, 0, 0].map(() => new THREE.Color()); this.calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; this.zero(); this.mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), { name: 'toy' }); this.mesh('gold', THINGS.gold, CAP.gold); this.mesh('shroom', THINGS.shroom, CAP.shroom); }
  zero() { Object.assign(this, { w: null, next: null, left: 0, r: 0, dir: 0, t: 0, n: 0, got: 0, made: 0, guide: null, spots: [], fish: [], gold: [], wall: [], raised: new Set(), chat: 3, talk: 2.5, scan: 0, cash: 0 }); }
  get on() { return !!this.w; }
  get W() { return WORLDS[this.w]; }
  /** everything the simulation should know about the world you are in */
  get gift() { return this.w && this.dir >= 0 ? this.W.on : null; }

  /** one swallow. n: how many worlds. secs: all of them together. All seven come round before any comes twice */
  start(n, secs, guide) {
    const L = []; for (let i = 0; i < n; i++) { if (!this.order.length) this.order = [...IDS].sort(() => rnd() - 0.5); const id = this.order.shift(); if (L.includes(id) || (id === this.w && !i)) { this.order.push(id); i -= this.order.length > 1 ? 1 : 0; continue; } L.push(id); }
    this.got = this.w ? this.got : 0; this.made = this.w ? this.made : 0; this.todo = L; this.each = secs / Math.max(1, L.length); if (guide && !this.guide) { const P = this.G.sim.player; this.guide = { x: P.x - 1.6, z: P.z + 1.4, y: P.y, h: 0, model: true, hop: 0 }; this.talk = 2.2; } if (this.w) this.dir = -1; else this.enter(L.shift());
  }
  enter(id) {
    const G = this.G; this.w = id; this.left = this.each; this.dir = 1; this.r = this.calm ? 9 : 0; this.n++; this.scan = 0; this.spots = []; this.fish = []; this.wall = []; this.gold = []; this.chat = 2; this.build(); this.stock(); G.drugs.mix(); G.audio.whoosh(); G.audio.notes([64, 71, 76, 83, 88], 'sine', 0.16, 0.09, 0.5); G.buzz([20, 30, 20]); G.pop(this.W.n, this.W.s, 'hot'); if (this.W.blood) G.fx.bl.material.color.setHex(this.W.blood);
    G.tip('trip', 'Walk into anything gold. You find out later what it was.', 5);
  }
  /** back to the city as it is. quick: no goodbyes */
  end(quick) {
    if (!this.w) return; const G = this.G; if (quick) { this.clear(); return; } this.todo = []; this.dir = -1; this.bye = true; if (this.guide) G.ui.say(this.guide, speak(G, LINES.bye), 2.6);
  }
  clear() {
    const G = this.G; this.settle(); G.fx.bl.material.color.setHex(0x8a0508); for (const p of this.raised) if (!p.high) p.lift = 0; for (const k in this.L) this.L[k].visible = false; const n = this.got, v = this.made; this.zero(); this.u.uWk.value.x = 0; G.drugs.mix(); return [n, v];
  }
  /** what the gold things were. Paid when it is over, so nothing is ever lost with the trip */
  settle() { const G = this.G; if (this.made) { G.earn(this.made, null, true); if (G.m === 'play') G.pop(`Those were ${rnd.pick(WERE)}`, this.made, 'hot'); } this.made = 0; this.got = 0; }

  /* ---------- making things ---------- */
  mesh(k, make, cap) { let m = this.L[k]; if (!m) { const g = mergeGeometries(make()); g.computeBoundingSphere(); m = this.L[k] = new THREE.InstancedMesh(g, WORLDS.zoo.grow.includes(k) || STILL.includes(k) ? this.G.sim.mats.prop : this.mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.count = 0; m.visible = false; this.G.gfx.scene.add(m); } return m; }
  build() { const W = this.W; for (const h of W.heads || []) this.mesh('h_' + h, () => HEADS[h]().map((g) => { g.translate(0, -1.56, 0); g.scale(1.35, 1.35, 1.35); g.translate(0, 1.56, 0); return g; }), 40); for (const k of [...(W.grow || []), W.swim?.[0], W.big, 'gold', this.guide && 'toad'].filter(Boolean)) this.mesh(k, THINGS[k], CAP[k]); if (W.cars) { this.mesh('car', THINGS.car, CAP.car); this.mesh('cap', THINGS.cap, CAP.cap); } if (W.walls) this.mesh('wall', () => eyeball(1), CAP.wall); }
  /** half of what the camera sees, in metres, sideways and up the screen */
  get view() { const H = this.G.cam.H || 26, up = reach(H)[0]; return [(H / 2 + up * FLAT * LENS) * this.G.gfx.camera.aspect + 2, up + 2]; }
  /** a free bit of ground in the picture, at least a metres from you. pave: not on the road */
  free(a, r = 0.7, pave) { const s = this.G.sim, F = s.focus(), [w, h] = this.view; for (let i = 0; i < 14; i++) { const q = rnd.range(-w, w), u = rnd.range(-h, h), x = F.x + (q - u) * 0.7071, z = F.z - (q + u) * 0.7071, y = City.groundY(x, z); if (Math.hypot(q, u) < a) continue; if (!City.inBounds(x, z, 1) || y < -0.2 || (pave && y < 0.1) || s.hitStatic(x, z, r)) continue; return { x, z, y }; } return null; }
  /** fish, gold and whatever else this world is full of */
  stock() {
    const W = this.W, G = this.G, s = G.sim, F = s.focus(); if (s.room) return; if (W.swim) for (let i = 0; i < W.swim[1]; i++) this.fish.push({ x: F.x + rnd.range(-15, 15), z: F.z + rnd.range(-15, 15), y: rnd.range(0.9, W.lift ? 3.6 : 2.6), h: rnd() * TAU, v: rnd.range(0.7, 2.4), s: rnd.range(0.7, 1.5), c: rnd.pick(HUES[W.swim[0]]), o: rnd() * 9 });
    if (W.big) this.whale = { x: F.x - 17, z: F.z + 13, h: 1.9 }; for (let i = 0; i < 6; i++) { const q = this.free(4, 0.8); if (q) this.gold.push({ ...q, o: rnd() * 6, k: 0 }); }
  }
  /** walls that face the camera, worked out once */
  faces() { if (this.F) return this.F; const L = this.F = []; for (const c of City.colliders) { if (c.tree || !(c.h > 4)) continue; const w = c.x1 - c.x0, d = c.z1 - c.z0; if (Math.min(w, d) < 4) continue; for (let y = 2.6; y < Math.min(c.h - 1, 12); y += 3.1) { for (let x = c.x0 + 1.8 + (y % 2); x < c.x1 - 1; x += 3.9) L.push([x, y, c.z1 + 0.15]); for (let z = c.z0 + 1.8 + (y % 2); z < c.z1 - 1; z += 3.9) L.push([c.x1 + 0.15, y, z]); } } return L; }

  /* ---------- every step ---------- */
  update(dt) {
    if (!this.w) return; const G = this.G, s = G.sim, P = s.player, W = this.W; this.t += dt; if (P.dead) { this.clear(); return; } if (this.dir > 0) { if ((this.left -= dt) <= 0) { if (this.todo.length) this.dir = -1; else this.left = 0.01; } }
    // gold is yours the moment you touch it
    for (const g of this.gold) if (!g.hit && d2(g.x, g.z, P.car ? P.car.x : P.x, P.car ? P.car.z : P.z) < (P.car ? 7 : 1.9)) { g.hit = this.t; this.got++; this.made += Math.round((14 + G.save.lvl * 4) * rnd.range(0.7, 1.4) * Math.min(3, 1 + this.got * 0.12)); G.audio.star(Math.min(5, this.got % 6)); G.buzz(12); s.fx.sparks(g.x, g.y + 1, g.z, 10); }
    // plants that fell behind come up again further on, and gold that is out of reach moves closer
    if ((this.scan -= dt) <= 0 && !s.room) {
      this.scan = 0.4; const F = s.focus(), V = Math.hypot(...this.view) + 2; this.gold = this.gold.filter((g) => !(g.hit && this.t - g.hit > 0.5) && d2(g.x, g.z, F.x, F.z) < 900); if (this.gold.length < 5 && this.dir > 0) { const q = this.free(8, 0.8); if (q) this.gold.push({ ...q, o: rnd() * 6, k: 0 }); }
      for (const k of W.grow || []) { const L = this.spots.filter((q) => q.k === k); for (const q of L) if (d2(q.x, q.z, F.x, F.z) > V * V) this.spots.splice(this.spots.indexOf(q), 1); for (let i = L.length; i < CAP[k] && i < L.length + 6; i++) { const q = this.free(2.6, 0.7, TALL.includes(k) && rnd() < 0.7); if (q && !this.spots.some((o) => d2(o.x, o.z, q.x, q.z) < (k === 'crater' && o.k === k ? 14 : 5))) this.spots.push({ ...q, k, a: rnd() * TAU, s: rnd.range(0.7, 1.2) * (q.y < 0.1 && TALL.includes(k) ? 0.7 : 1), c: HUES[k] ? rnd.pick(HUES[k]) : 0xffffff, t: this.t, o: rnd() * 6 }); } }
      if (W.walls) { const near = []; for (const f of this.faces()) { const d = d2(f[0], f[2], F.x, F.z); if (d < 700) near.push([d, f]); } near.sort((a, b) => a[0] - b[0]); const old = new Map(this.wall.map((q) => [q.f, q])); this.wall = near.slice(0, CAP.wall).map(([, f]) => old.get(f) || { f, s: 0.55 + (Math.abs(Math.sin(f[0] * 7 + f[2] * 3 + f[1])) * 0.6), t: this.t, b: rnd.range(1, 6) }); }
    }
    if (W.bubbles && rnd() < dt * 7) { const F = s.focus(); s.fx.smoke.add({ x: F.x + rnd.range(-11, 11), y: 0.3, z: F.z + rnd.range(-11, 11), vy: rnd.range(0.8, 1.9), life: rnd.range(1.6, 3), s0: 0.16, s1: 0.34, a: 0.75, r: 0.9, gr: 1.2, b: 1.3 }); }
    if (W.lift && s.tick !== this.lt) { for (const p of s.peds) if (!p.high && !p.dead && !p.fly && !p.lame && !p.out && p.role !== 'host' && p.actor.root.visible) { p.lift = W.lift * (0.6 + 0.4 * Math.sin(s.t * 1.7 + (p.born || 0))) * clamp((this.r - dist(p.x, p.z, P.x, P.z)) / 3, 0, 1) || 0; this.raised.add(p); } }
    this.voices(dt); this.lead(dt);
  }
  /** who says what. The street is part of it, now and then somebody sober is not */
  voices(dt) {
    const G = this.G, s = G.sim, P = s.player; if ((this.chat -= dt) > 0 || G.ui.talking() > 1 || s.stars > 2) return; this.chat = rnd.range(4, 7); const L = s.peds.filter((p) => p.role === 'ped' && !p.dead && !p.high && !p.out && p.state !== 'held' && !p.room === !s.room && dist(p.x, p.z, P.x, P.z) < 9 && s.inView(p.x, p.z)); if (!L.length) { this.chat = 1; return; } const p = rnd.pick(L); G.ui.say(p, speak(G, rnd() < 0.36 ? LINES.sober : LINES[this.w]), 2.8);
  }
  /** the toad hops after you and has opinions */
  lead(dt) {
    const T = this.guide, G = this.G, s = G.sim, P = s.focus(); if (!T) return; const d = dist(T.x, T.z, P.x, P.z), v = d > 14 ? 0 : d > 2.6 ? Math.min(9, 2.4 + d) : 0; if (d > 16) { T.x = P.x - 2; T.z = P.z + 1.6; } T.h = Math.atan2(P.x - T.x, P.z - T.z); if (v || T.hop > 0) { T.hop = (T.hop + dt * 2.6) % 1; if (v < 0.1 && T.hop < dt * 2.7) T.hop = 0; T.x += Math.sin(T.h) * v * dt; T.z += Math.cos(T.h) * v * dt; } T.y = (s.room ? 0 : City.groundY(T.x, T.z)) + Math.sin(T.hop * Math.PI) * 0.6;
    if ((this.talk -= dt) <= 0 && !this.bye && G.ui.talking() < 2) { this.talk = rnd.range(7, 11); G.ui.say(T, speak(G, T.met ? LINES.toad : LINES.hi), 3.2); T.met = true; }
  }
  /** you hit somebody */
  hit(p, d) {
    if (!this.w || !p?.actor) return null; const s = this.G.sim, P = s.player, W = this.W; if (W.fling && P.w === 'fists' && !p.dead && !p.boss && !p.fly && !p.lame && !p.shop && ['ped', 'gang', 'cop'].includes(p.role) && p.last?.kind === 'fists') { const a = Math.atan2(p.x - P.x, p.z - P.z); p.fly = true; p.vy = 7.5; p.vx = Math.sin(a) * 7; p.vz = Math.cos(a) * 7; p.lift = 0; }
    return W.words ? (d > 40 ? rnd.pick(['KAPOW!', 'SPLAT!', 'BOOM!']) : rnd.pick(['POW!', 'BAM!', 'WHAM!', 'OOF!', 'THWACK!'])) : null;
  }
  /** is this car a duck right now? The ring has to pass it first */
  duck(c) { return !!this.w && !!this.W.cars && dist(c.x, c.z, this.cx || 0, this.cz || 0) < this.r; }

  /* ---------- every frame ---------- */
  draw(dt) {
    if (!this.w) return; const G = this.G, s = G.sim, W = this.W, F = s.focus(), cam = G.gfx.camera, H = G.cam.H || 26, full = H * 1.15 + 4, [VW, VH] = this.view; this.cx = F.x; this.cz = F.z;
    if (dt) { if (this.dir > 0) this.r = Math.min(full, this.r + dt * (this.calm ? 99 : 5 + this.r * 2.4)); else if (this.dir < 0) { this.r = this.calm ? 0 : this.r - dt * (6 + this.r * 2.6); if (this.r <= 0) { this.r = 0; if (this.todo.length) this.enter(this.todo.shift()); else { this.clear(); this.after(); } return; } } }
    // colours
    const u = this.u, t = this.t, f = W.spin ? Math.sin(t * 0.5) * W.spin : 0; for (let i = 0; i < 3; i++) { this.pal[i].setHex(W.pal[i]); if (f && !this.calm) this.pal[i].offsetHSL(f * (i === 1 ? 1.4 : 1), 0, 0); u[`uW${i}`].value.copy(this.pal[i]); } u.uWk.value.set(W.k, W.edge || 0, W.flat || 0, 0); _p.set(F.x, 0.8, F.z).project(cam); u.uWf.value.set(_p.x * 0.5 + 0.5, _p.y * 0.5 + 0.5, this.r >= full ? 99 : this.r / H);
    const N = {}, put = (k, x, y, z, h, sx, sy = sx, sz = sx, c = 0xffffff, pitch = 0) => { const m = this.L[k], i = N[k] || 0; if (!m || i >= m.instanceMatrix.count) return; N[k] = i + 1; _q.setFromEuler(_e.set(pitch, h, 0)); m.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz))); if (c?.isColor) m.instanceColor.setXYZ(i, c.r, c.g, c.b); else { C.setHex(c); m.instanceColor.setXYZ(i, C.r, C.g, C.b); } }, pop = (x, z, d = 1.6) => clamp((this.r - dist(x, z, F.x, F.z)) / d, 0, 1), far = (x, z) => !s.onScreen(x, z, 3);
    if (!s.room) {
      for (const q of this.spots) { const k = pop(q.x, q.z) * clamp((t - q.t) * 1.6, 0, 1), e = k * (2 - k); if (k > 0 && !far(q.x, q.z)) { const look = q.k === 'stalk' ? Math.atan2(F.x - q.x, F.z - q.z) : q.k === 'lolly' || q.k === 'cane' || q.k === 'flag' ? 0 : q.a; put(q.k, q.x, q.y, q.z, look, q.s * e, q.s * e * (1 + Math.sin(t * 2 + q.o) * 0.03), q.s * e, q.c); } }
      for (const q of this.fish) { if (dt) { q.x += Math.sin(q.h) * q.v * dt; q.z += Math.cos(q.h) * q.v * dt; q.h += Math.sin(t * 0.5 + q.o) * dt * 0.5; const dx = q.x - F.x, dz = q.z - F.z; let r = (dx - dz) * 0.7071, u = -(dx + dz) * 0.7071; if (Math.abs(r) > VW) r -= Math.sign(r) * 2 * VW; if (Math.abs(u) > VH) u -= Math.sign(u) * 2 * VH; q.x = F.x + (r - u) * 0.7071; q.z = F.z - (r + u) * 0.7071; } const k = pop(q.x, q.z) * q.s; if (k > 0.02 && !far(q.x, q.z)) put(W.swim[0], q.x, q.y + Math.sin(t * 1.3 + q.o) * 0.25, q.z, W.swim[0] === 'planet' ? t * 0.3 + q.o : q.h + Math.sin(t * 7 + q.o) * (W.swim[0] === 'fish' ? 0.14 : 0), k * (W.swim[0] === 'moth' ? 0.6 + Math.abs(Math.sin(t * 9 + q.o)) * 0.5 : 1), k, k, q.c); }
      if (W.big && this.whale) { const q = this.whale; if (dt) { q.x += Math.sin(q.h) * 1.7 * dt; q.z += Math.cos(q.h) * 1.7 * dt; const dx = q.x - F.x, dz = q.z - F.z, d = Math.hypot(dx, dz) || 1; if (d < 9) { q.x += dx / d * dt * 3; q.z += dz / d * dt * 3; } if (d > 26) { q.h = Math.atan2(-dx, -dz) + 0.7; q.x = F.x + dx / d * 25; q.z = F.z + dz / d * 25; } } const k = pop(q.x, q.z, 6) * 0.95; if (k > 0) put('whale', q.x, 2.6 + Math.sin(t * 0.8) * 0.3, q.z, q.h, k, k, k, 0xffffff, Math.sin(t * 0.8) * 0.05); }
      for (const q of this.wall) { const [x, y, z] = q.f, k = Math.min(pop(x, z), clamp((t - q.t) * 2, 0, 1)) * q.s; if (k <= 0) continue; const dx = F.x - x, dz = F.z - z, b = (t + q.b) % 5.2, lid = b < 0.16 ? Math.max(0.1, Math.abs(b - 0.08) / 0.08) : 1; put('wall', x, y, z, Math.atan2(dx, dz), k, k * lid, k, 0xffffff); }
      for (const g of this.gold) { g.k = damp(g.k, pop(g.x, g.z), 6, dt); const a = g.hit ? (t - g.hit) * 2 : 0, k = g.k * (g.hit ? Math.max(0, 1 - a) * 1.5 : 1); if (k > 0.02) put('gold', g.x, g.y + 1.05 + Math.sin(t * 2.4 + g.o) * 0.16 + a * 2.4, g.z, t * 1.8 + g.o, k, k, k, GOLD); }
      if (W.cars) for (const c of s.cars) if (this.duck(c) && s.onScreen(c.x, c.z, 6)) { const M = c.model, k = clamp(M.L / 4.4, 0.7, 2), b = 1 + Math.sin(s.t * 9 + c.x) * Math.min(0.035, (c.speed || 0) * 0.004), w = c.dead ? BURNT : 0xffffff; put('car', c.x, c.y, c.z, c.h, k, k * b, k, w, c.pitch || 0); if (c.role === 'cop' || M.id === 'police' || M.id === 'swat') put('cap', c.x, c.y, c.z, c.h, k, k * b, k, 0xffffff, c.pitch || 0); }
    }
    const T = this.guide; if (T && !this.G.sim.locked) { const k = pop(T.x, T.z), q = T.hop ? 1 + Math.sin(T.hop * Math.PI) * 0.12 : 1 + Math.sin(t * 2.2) * 0.02; put('toad', T.x, T.y, T.z, T.h, k / Math.sqrt(q), k * q, k / Math.sqrt(q)); }
    if (W.heads) for (const p of s.peds) { const a = p.actor; if (!a.root.visible || !a.rig.visible || p.car || p.gibbed || a.cut.head || pop(p.x, p.z, 0.5) < 1) continue; const h = 'h_' + W.heads[(p.trait ??= Math.floor(rnd() * 60)) % W.heads.length], m = this.L[h], i = N[h] || 0; if (!m || i >= 40) continue; const S = a.mesh.skeleton, j = (this.hb ??= S.bones.findIndex((b) => b.name === 'Head')); N[h] = i + 1; S.bones[j].updateWorldMatrix(true, false); _m.multiplyMatrices(S.bones[j].matrixWorld, S.boneInverses[j]).multiply(a.mesh.bindMatrix).multiply(CM); m.setMatrixAt(i, _m); }
    for (const k in this.L) { const m = this.L[k], c = N[k] || 0; m.count = c; m.visible = c > 0; if (c) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
  /** the first thing you hear when you are back */
  after() { const G = this.G, s = G.sim, P = s.player, p = s.peds.filter((q) => q.role === 'ped' && !q.dead && !q.high && !q.room === !s.room && s.inView(q.x, q.z)).sort((a, b) => d2(a.x, a.z, P.x, P.z) - d2(b.x, b.z, P.x, P.z))[0]; if (p && dist(p.x, p.z, P.x, P.z) < 12) G.ui.say(p, speak(G, LINES.back), 3); }
}
const CM = new THREE.Matrix4().makeScale(0.01, 0.01, 0.01), GOLD = new THREE.Color(1.7, 0.8, 0.05), BURNT = new THREE.Color(0.12, 0.1, 0.1);
