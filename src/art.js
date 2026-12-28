// Pictures for the casino, drawn with code: the symbols on the machines, playing cards, chips and dice.
import { face, rank, suit, SLOTS } from './games.js';
import { TAU } from './util.js';

const memo = new Map(); export const SUITS = ['♠', '♥', '♦', '♣'];
const canvas = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const word = (g, t, x, y, s, c, edge, w = 6) => { g.font = `400 ${s}px Anton,Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (edge) { g.lineWidth = w; g.lineJoin = 'round'; g.strokeStyle = edge; g.strokeText(t, x, y); } g.fillStyle = c; g.fillText(t, x, y); };
const disc = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c; g.fill(); }, oval = (g, x, y, a, b, r, c) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fillStyle = c; g.fill(); };
const poly = (g, L, c) => { g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = c; g.fill(); }, stroke = (g, w, c, f) => { g.beginPath(); f(g); g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c; g.stroke(); };
const star = (g, x, y, R, r, n, c, a = -TAU / 4) => poly(g, Array.from({ length: n * 2 }, (_, i) => { const q = a + i / n * TAU / 2, d = i % 2 ? r : R; return [x + Math.cos(q) * d, y + Math.sin(q) * d]; }), c);
/** the head of the house, from the side */
function gator(g, x, y, s, hide = '#5d8f3a', dark = '#3f6a28') {
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-38, 6); g.quadraticCurveTo(-36, -20, -14, -22); g.quadraticCurveTo(-4, -30, 4, -18); g.lineTo(36, -10); g.quadraticCurveTo(46, -14, 46, -4); g.quadraticCurveTo(46, 4, 38, 4); g.lineTo(-8, 8); g.lineTo(34, 20); g.quadraticCurveTo(42, 24, 34, 28); g.lineTo(-20, 28); g.quadraticCurveTo(-38, 26, -38, 6); g.fillStyle = hide; g.fill(); for (let i = 0; i < 6; i++) { poly(g, [[2 + i * 6.4, 5.6], [5 + i * 6.4, 13], [8 + i * 6.4, 5.4]], '#fff'); if (i < 5) poly(g, [[4 + i * 6, 13 + i * 1.8], [6.5 + i * 6, 8 + i * 1.7], [9.5 + i * 6, 14.6 + i * 1.8]], '#fff'); }
  for (let i = 0; i < 4; i++) disc(g, -30 + i * 7, -8 - i * 3.2, 3, dark); disc(g, -5, -19, 7.5, hide); disc(g, -4, -19.5, 5, '#ffe14a'); oval(g, -3.4, -19.5, 1.3, 4.4, 0, '#14100f'); disc(g, 40, -8, 2, dark); g.restore();
}
const DRAW = {
  seven(g) { word(g, '7', 51, 55, 88, '#ff3b30', '#ffd34a', 9); }, bar(g) { for (const [y, c] of [[24, '#f5bd2b'], [50, '#f6eddb'], [76, '#f5bd2b']]) { g.fillStyle = '#14100f'; g.beginPath(); g.roundRect(12, y - 11, 76, 22, 5); g.fill(); g.lineWidth = 2.5; g.strokeStyle = c; g.stroke(); word(g, 'BAR', 50, y + 1.5, 18, c); } },
  palm(g) { disc(g, 62, 36, 24, '#ffb04a'); stroke(g, 9, '#9a6a3a', (q) => { q.moveTo(46, 90); q.quadraticCurveTo(52, 62, 46, 40); }); for (const [x, y, u, v] of [[14, 52, 22, 24], [22, 24, 34, 16], [56, 8, 50, 14], [82, 28, 66, 14], [84, 56, 74, 26], [36, 60, 34, 36]]) stroke(g, 10, '#3fa65a', (q) => { q.moveTo(46, 38); q.quadraticCurveTo(u, v, x, y); }); stroke(g, 5, '#f6d79a', (q) => { q.moveTo(20, 92); q.lineTo(80, 92); }); },
  star(g) { star(g, 50, 53, 45, 20, 5, '#c98a12'); star(g, 50, 51, 39, 17, 5, '#ffd23f'); star(g, 47, 47, 18, 8, 5, '#fff2b0'); }, coin(g) { disc(g, 50, 52, 41, '#b87f12'); disc(g, 50, 49, 40, '#ffcf3a'); disc(g, 50, 49, 31, '#e9a91e'); word(g, '$', 50, 51, 52, '#fff3c0'); },
  cherry(g) { stroke(g, 5, '#4f9a3a', (q) => { q.moveTo(32, 62); q.quadraticCurveTo(38, 30, 62, 14); q.quadraticCurveTo(64, 40, 68, 60); }); oval(g, 76, 18, 16, 8, 0.4, '#5fbf4a'); for (const [x, y] of [[32, 70], [68, 68]]) { disc(g, x, y, 20, '#c4122a'); disc(g, x, y, 18, '#ee2a40'); oval(g, x - 7, y - 7, 5, 3.4, -0.7, '#ffb3bd'); } },
  flamingo(g) { stroke(g, 4, '#d8467a', (q) => { q.moveTo(46, 66); q.lineTo(46, 95); q.moveTo(56, 66); q.lineTo(62, 80); q.lineTo(50, 84); }); oval(g, 48, 56, 25, 15, -0.2, '#ff6fa8'); oval(g, 38, 55, 16, 9, -0.35, '#ff9ac2'); stroke(g, 9, '#ff6fa8', (q) => { q.moveTo(68, 52); q.bezierCurveTo(94, 40, 50, 34, 62, 16); }); disc(g, 64, 15, 9, '#ff6fa8'); poly(g, [[70, 11], [88, 20], [72, 21]], '#2a1c22'); disc(g, 66, 13, 2, '#14100f'); },
  gator(g) { disc(g, 50, 50, 46, '#f5bd2b'); disc(g, 50, 50, 41, '#1d4a3a'); gator(g, 47, 49, 0.86); }, wild(g) { g.save(); g.translate(50, 50); g.rotate(TAU / 8); g.fillStyle = '#ffd23f'; g.fillRect(-35, -35, 70, 70); g.fillStyle = '#a12fd0'; g.fillRect(-30, -30, 60, 60); g.restore(); word(g, 'WILD', 50, 52, 33, '#fff', '#4a0f66', 7); },
  jack(g) { star(g, 50, 50, 49, 34, 14, '#ff5a2e'); star(g, 50, 50, 42, 30, 14, '#ffd23f'); gator(g, 47, 45, 0.78, '#e9a51c', '#a86a08'); word(g, 'JACKPOT', 50, 80, 20, '#fff', '#8a1420', 6); },
};
/** one symbol as a canvas, drawn once */
export function symbol(id, s = 132) { const k = id + s; if (memo.has(k)) return memo.get(k); const c = canvas(s), g = c.getContext('2d'); g.scale(s / 100, s / 100); DRAW[id](g); memo.set(k, c); return c; }
export const picture = (id) => { const k = 'url' + id; if (!memo.has(k)) memo.set(k, symbol(id).toDataURL()); return memo.get(k); };
/** what glows on the machines across the room */
export function screenArt() { const c = canvas(384, 128), g = c.getContext('2d'); ['gold', 'neon', 'swamp'].forEach((id, q) => { g.fillStyle = ['#3a2408', '#2c0a30', '#08281c'][q]; g.fillRect(q * 128, 0, 128, 128); const K = Object.keys(SLOTS[id].S); for (let i = 0; i < 3; i++) { g.fillStyle = '#f6eddb'; g.fillRect(q * 128 + 5 + i * 40, 12, 38, 104); for (let j = 0; j < 2; j++) g.drawImage(symbol(K[(i * 2 + j * 3 + q) % K.length]), q * 128 + 6 + i * 40, 16 + j * 50, 36, 44); } }); return c; }

/** a playing card you can read across a bus */
export function cardEl(c, i = 0) { const e = document.createElement('i'); e.style.setProperty('--i', i); if (c == null) { e.className = 'card back'; return e; } e.className = 'card' + (suit(c) === 1 || suit(c) === 2 ? ' red' : ''); e.dataset.c = c; e.innerHTML = `<b>${face(c)}</b><s>${SUITS[suit(c)]}</s>`; void rank; return e; }
/** a die as nine dots */
export function dieEl(n) { const e = document.createElement('i'); e.className = 'die d' + n; e.innerHTML = '<u></u>'.repeat(9); return e; }
export { gator as gatorHead, canvas, word, disc, star };
