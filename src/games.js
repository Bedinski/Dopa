// The rules of every game in the casino, and nothing else: no screen, no money, no sound. R is a dice roller that returns 0..1,
// so the tests can play a hundred thousand hands and check that the odds are what the sign on the door says.

/* ---------- cards ---------- */
// a card is a number: rank 2..14 times four plus suit
export const rank = (c) => c >> 2, suit = (c) => c & 3, card = (r, s) => r * 4 + s;
export const face = (c) => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[rank(c)] || String(rank(c)));
export function shuffle(L, R) { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }
export function pack(n = 1) { const L = []; for (let k = 0; k < n; k++) for (let r = 2; r < 15; r++) for (let s = 0; s < 4; s++) L.push(card(r, s)); return L; }

/* ---------- blackjack ---------- */
const worth = (c) => (rank(c) === 14 ? 11 : Math.min(10, rank(c)));
/** total and whether an ace still counts as eleven */
export function total(H) { let n = 0, a = 0; for (const c of H) { n += worth(c); if (rank(c) === 14) a++; } while (n > 21 && a) { n -= 10; a--; } return { n, soft: a > 0 }; }
export class Blackjack {
  constructor(R, decks = 4) { this.R = R; this.decks = decks; this.shoe = []; this.count = 0; this.hands = []; this.dealer = []; this.on = false; }
  /** what somebody who counts cards would know: above zero, the rest of the deck is on your side */
  get heat() { return this.count / Math.max(0.5, this.shoe.length / 52); }
  draw(hidden) { const c = this.shoe.pop(); if (!hidden) this.see(c); return c; }
  see(c) { const r = rank(c); this.count += r < 7 ? 1 : r > 9 ? -1 : 0; }
  fresh() { this.shoe = shuffle(pack(this.decks), this.R); this.count = 0; this.new = true; }
  deal(bet) {
    this.new = false; if (this.shoe.length < this.decks * 14) this.fresh(); this.dealer = []; const p = [this.draw()]; this.dealer.push(this.draw()); p.push(this.draw()); this.dealer.push(this.draw(true)); this.hands = [{ cards: p, bet, done: false }]; this.i = 0; this.on = true; this.shown = false;
    if (this.natural(p) || this.natural(this.dealer)) this.end(); return this;
  }
  natural(H) { return H.length === 2 && total(H).n === 21; }
  get hand() { return this.hands[this.i]; }
  can() { const h = this.hand; if (!this.on || !h) return {}; const two = h.cards.length === 2; return { hit: true, stand: true, double: two && !h.aces, split: two && this.hands.length < 4 && worth(h.cards[0]) === worth(h.cards[1]) && !h.aces }; }
  hit() { const h = this.hand; h.cards.push(this.draw()); if (total(h.cards).n >= 21) this.next(); }
  stand() { this.next(); }
  double() { const h = this.hand; h.bet *= 2; h.dbl = true; h.cards.push(this.draw()); this.next(); }
  split() { const h = this.hand, c = h.cards.pop(), aces = rank(c) === 14; h.split = true; const b = { cards: [c], bet: h.bet, done: false, split: true }; h.cards.push(this.draw()); b.cards.push(this.draw()); this.hands.splice(this.i + 1, 0, b); if (aces) { h.aces = b.aces = true; this.i++; this.next(); } else if (total(h.cards).n === 21) this.next(); }
  next() { this.hand.done = true; this.i++; if (this.i >= this.hands.length) this.end(); else if (total(this.hand.cards).n === 21) this.next(); }
  /** the dealer turns over and draws to seventeen */
  end() {
    this.i = this.hands.length; this.on = false; this.shown = true; this.see(this.dealer[1]); const live = this.hands.some((h) => total(h.cards).n <= 21 && !(this.natural(h.cards) && !h.split)); if (live) while (total(this.dealer).n < 17) this.dealer.push(this.draw()); const D = total(this.dealer).n, dn = this.natural(this.dealer);
    for (const h of this.hands) { const n = total(h.cards).n, nat = this.natural(h.cards) && !h.split; h.res = n > 21 ? 'bust' : nat && dn ? 'push' : nat ? 'blackjack' : dn ? 'lose' : D > 21 || n > D ? 'win' : n === D ? 'push' : 'lose'; h.back = { bust: 0, lose: 0, push: 1, win: 2, blackjack: 2.5 }[h.res] * h.bet; } this.back = this.hands.reduce((a, h) => a + h.back, 0); this.put = this.hands.reduce((a, h) => a + h.bet, 0);
  }
}
/** what the book says you should do. The dealer's cousin will tell you for a drink */
export function book(cards, up, can) {
  const { n, soft } = total(cards), d = worth(up), a = worth(cards[0]);
  if (can.split) { if (a === 11 || a === 8) return 'split'; if ((a === 2 || a === 3 || a === 7) && d < 8) return 'split'; if (a === 6 && d < 7) return 'split'; if (a === 9 && d < 10 && d !== 7) return 'split'; }
  if (soft) { if (can.double && ((n === 18 && d > 2 && d < 7) || (n === 17 && d > 2 && d < 7) || (n < 17 && d > 3 && d < 7))) return 'double'; return n > 18 || (n === 18 && d < 9) ? 'stand' : 'hit'; }
  if (can.double && ((n === 11 && d < 11) || (n === 10 && d < 10) || (n === 9 && d > 2 && d < 7))) return 'double'; return n > 16 || (n > 12 && d < 7) || (n === 12 && d > 3 && d < 7) ? 'stand' : 'hit';
}

/* ---------- roulette ---------- */
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const SPOTS = { red: ['Red', 2, (n) => RED.has(n)], black: ['Black', 2, (n) => n > 0 && !RED.has(n)], odd: ['Odd', 2, (n) => n % 2 === 1], even: ['Even', 2, (n) => n > 0 && n % 2 === 0], low: ['1–18', 2, (n) => n > 0 && n < 19], high: ['19–36', 2, (n) => n > 18], d1: ['1–12', 3, (n) => n > 0 && n < 13], d2: ['13–24', 3, (n) => n > 12 && n < 25], d3: ['25–36', 3, (n) => n > 24] };
for (let i = 0; i < 37; i++) SPOTS['n' + i] = [String(i), 36, (n) => n === i];
export const spin = (R) => WHEEL[Math.floor(R() * 37)];
/** everything that comes back, stakes included */
export const paid = (bets, n) => Object.entries(bets).reduce((a, [k, v]) => a + (SPOTS[k][2](n) ? v * SPOTS[k][1] : 0), 0);

/* ---------- slots ---------- */
// pay: three in a row, times the bet on that line. free: how many scatters start the free spins
export const SLOTS = {
  gold: { name: 'Gator Gold', sub: 'Three gators, eight free spins', c: 0xf2c23c, line: 'Free spins pay double', S: { seven: [3, 150], bar: [5, 50], palm: [7, 25], star: [9, 14], coin: [12, 10], cherry: [14, 6], gator: [3, 0], wild: [2, 300] }, two: { cherry: 1 }, free: 8, mul: 2 },
  neon: { name: 'Neon Nights', sub: 'Small wins, all night', c: 0xff4fc8, line: 'Something nearly every other spin', S: { seven: [3, 100], bar: [6, 35], flamingo: [9, 18], star: [11, 12], coin: [14, 9], cherry: [16, 6], wild: [3, 200] }, two: { cherry: 2 } },
  swamp: { name: 'Swamp Thing', sub: 'The jackpot grows until somebody takes it', c: 0x5fd08a, line: 'Three golden gators on the middle row', S: { jack: [5, 0], seven: [3, 250], bar: [5, 80], flamingo: [8, 32], palm: [10, 18], coin: [13, 11], cherry: [14, 7], wild: [2, 500] }, two: { cherry: 1 }, pot: true },
};
/** five lines over three rows: straight across, and both diagonals */
export const LINES = [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]];
const reel = {}; const strip = (id) => (reel[id] ||= Object.entries(SLOTS[id].S).flatMap(([k, [w]]) => Array(w).fill(k)));
/** what one line is worth, in line bets */
export function lineWin(id, a, b, c) {
  const M = SLOTS[id], L = [a, b, c]; if (L.includes('gator') || (L.includes('jack') && !(a === 'jack' && b === 'jack' && c === 'jack'))) return 0; const real = L.filter((k) => k !== 'wild'); if (!real.length) return M.S.wild[1]; if (real.every((k) => k === real[0])) return M.S[real[0]][1];
  for (const k in M.two) if (L.slice(0, 2).every((q) => q === k || q === 'wild') && L.slice(0, 2).includes(k)) return M.two[k]; return 0;
}
/** one pull. cells[reel][row]; wins: which lines paid and how much of the whole bet */
export function pull(id, R, luck = 0) {
  const M = SLOTS[id], T = strip(id), go = () => [0, 1, 2].map(() => [0, 1, 2].map(() => T[Math.floor(R() * T.length)])); let cells = go(), out = score(id, cells); if (!out.win && !out.free && luck && R() < luck) { cells = go(); out = score(id, cells); } void M; return { cells, ...out };
}
export function score(id, cells) {
  const M = SLOTS[id], wins = []; let win = 0; LINES.forEach((l, i) => { const v = lineWin(id, cells[0][l[0]], cells[1][l[1]], cells[2][l[2]]) / LINES.length; if (v) { wins.push([i, v]); win += v; } }); const g = M.free ? cells.flat().filter((k) => k === 'gator').length : 0; return { wins, win, free: g > 2 ? M.free : 0, pot: !!M.pot && [0, 1, 2].every((i) => cells[i][1] === 'jack') };
}
/** the long-run return of a machine worked out exactly, without the jackpot */
export function rtp(id) {
  const M = SLOTS[id], E = Object.entries(M.S), W = E.reduce((a, [, [w]]) => a + w, 0); let line = 0; for (const [a, [x]] of E) for (const [b, [y]] of E) for (const [c, [z]] of E) line += x * y * z * lineWin(id, a, b, c); line /= W ** 3; if (!M.free) return line; const p = M.S.gator[0] / W; let q = 1; for (let k = 0; k < 3; k++) q -= [1, 9, 36][k] * p ** k * (1 - p) ** (9 - k); return line + q * M.free * M.mul * line / (1 - q * M.free);
}

/* ---------- dice ---------- */
// one player, four places to put money. Pass: 7 or 11 first wins, 2, 3 or 12 loses, anything else has to come again before a 7
export const DICE = { pass: ['Pass', 'With the dice'], dont: ["Don't pass", 'Against the dice'], field: ['Field', '2 3 4 9 10 11 12'], seven: ['Any seven', 'Pays 4 to 1'] };
export const roll = (R, load = 0) => { let a = 1 + Math.floor(R() * 6), b = 1 + Math.floor(R() * 6); if (load && R() < Math.abs(load)) [a, b] = load > 0 ? [1 + Math.floor(R() * 6), 0] : [a, b]; if (!b) b = 7 - a; return [a, b]; };
/** point 0 is a fresh start. Gives back what each bet returns (null: still riding) and the next point */
export function throwDice(bets, point, [a, b]) {
  const n = a + b, out = {}; let next = point; if (bets.field) out.field = [2, 12].includes(n) ? bets.field * (n === 12 ? 4 : 3) : [3, 4, 9, 10, 11].includes(n) ? bets.field * 2 : 0; if (bets.seven) out.seven = n === 7 ? bets.seven * 5 : 0;
  let pass = null; if (!point) { if (n === 7 || n === 11) pass = 'win'; else if (n < 4 || n === 12) pass = n === 12 ? 'bar' : 'lose'; else next = n; } else if (n === point) { pass = 'win'; next = 0; } else if (n === 7) { pass = 'lose'; next = 0; }
  if (pass) { if (bets.pass) out.pass = pass === 'win' ? bets.pass * 2 : 0; if (bets.dont) out.dont = pass === 'win' ? 0 : pass === 'bar' ? bets.dont : bets.dont * 2; if (bets.odds) out.odds = (pass === 'win') === !!bets.pass ? bets.odds * (1 + (bets.pass ? ODDS[point] : 1 / ODDS[point])) : 0; } return { n, out, next, pass };
}
/** true odds for a point: the only fair bet in the building */
export const ODDS = { 4: 2, 5: 1.5, 6: 1.2, 8: 1.2, 9: 1.5, 10: 2 };

/* ---------- gator races ---------- */
export const GATORS = ['Tax Evasion', 'Mr. Teeth', 'Florida Man', 'Handbag', 'Second Wife', 'Uncle Swamp', 'No Refunds', 'Belly Rub', 'Class Action', 'Lil Boots', 'Hospital Bill', 'Golf Hazard'];
/** six swimmers with a chance each. Odds pay a little less than they should, that is the house's bit */
export function field(R) { const names = shuffle(GATORS.slice(), R).slice(0, 6), w = names.map(() => 0.25 + R() ** 1.6 * 2.2), S = w.reduce((a, b) => a + b, 0); return names.map((name, i) => { const p = w[i] / S; return { name, p, odds: price(p) }; }); }
const price = (p) => { const f = 0.95 / p; return f < 3 ? Math.max(1.1, Math.floor(f * 10) / 10) : f < 10 ? Math.floor(f * 2) / 2 : Math.min(40, Math.floor(f)); };
/** who is first, second, third... dope: extra legs for one of them */
export function race(L, R, dope = {}) { const W = L.map((g, i) => g.p * (dope[i] || 1)), left = L.map((_, i) => i), out = []; while (left.length) { let s = left.reduce((a, i) => a + W[i], 0) * R(), k = 0; while (k < left.length - 1 && (s -= W[left[k]]) > 0) k++; out.push(left.splice(k, 1)[0]); } return out; }

/* ---------- the free wheel ---------- */
export const PRIZES = [['$250', 'cash', 250, 5], ['Ammo', 'ammo', 60, 4], ['$1,000', 'cash', 1000, 2], ['Product', 'drugs', 4, 4], ['$500', 'cash', 500, 4], ['Nothing', 'none', 0, 3], ['Gear', 'gear', 2, 3], ['$250', 'cash', 250, 5], ['Grenades', 'nade', 3, 3], ['$2,500', 'cash', 2500, 1], ['XP', 'xp', 150, 4], ['Sports car', 'car', 1, 1]];
export function luckyWheel(R) { let s = PRIZES.reduce((a, q) => a + q[3], 0) * R(); for (let i = 0; i < PRIZES.length; i++) if ((s -= PRIZES[i][3]) <= 0) return i; return 0; }

/* ---------- hold'em ---------- */
/** how good five to seven cards are: bigger wins. The first digit is the kind of hand */
export function best(C) {
  const n = new Uint8Array(15), s = [0, 0, 0, 0], bits = [0, 0, 0, 0]; let all = 0; for (const c of C) { const r = c >> 2, q = c & 3; n[r]++; s[q]++; bits[q] |= 1 << r; all |= 1 << r; } const run = (b) => { if (b & (1 << 14)) b |= 2; for (let h = 14; h > 4; h--) if (((b >> (h - 4)) & 31) === 31) return h; return 0; }; let fl = -1; for (let q = 0; q < 4; q++) if (s[q] > 4) fl = q;
  const V = (k, ...L) => { let v = k; for (let i = 0; i < 5; i++) v = v * 15 + (L[i] || 0); return v; }, top = (b, k, no = 0) => { const o = []; for (let h = 14; h > 1 && o.length < k; h--) if (b & (1 << h) && !(no & (1 << h))) o.push(h); return o; }; if (fl >= 0) { const h = run(bits[fl]); if (h) return V(8, h); }
  let four = 0, tri = 0, tri2 = 0, p1 = 0, p2 = 0; for (let h = 14; h > 1; h--) { if (n[h] === 4) four ||= h; else if (n[h] === 3) { if (!tri) tri = h; else tri2 ||= h; } else if (n[h] === 2) { if (!p1) p1 = h; else p2 ||= h; } }
  if (four) return V(7, four, ...top(all, 1, 1 << four)); if (tri && (tri2 || p1)) return V(6, tri, Math.max(tri2, p1)); if (fl >= 0) return V(5, ...top(bits[fl], 5)); const st = run(all); if (st) return V(4, st); if (tri) return V(3, tri, ...top(all, 2, 1 << tri)); if (p1 && p2) return V(2, p1, p2, ...top(all, 1, (1 << p1) | (1 << p2))); if (p1) return V(1, p1, ...top(all, 3, 1 << p1)); return V(0, ...top(all, 5));
}
export const HANDS = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
export const handName = (C) => (C.length < 5 ? (rank(C[0]) === rank(C[1]) ? 'Pair' : 'High card') : HANDS[Math.floor(best(C) / 15 ** 5)]);
/** how often this hand wins against n strangers, by playing it out */
export function equity(hole, board, n, R, sims = 160) {
  const used = new Set([...hole, ...board]), D = pack().filter((c) => !used.has(c)), need = 5 - board.length; let w = 0; for (let t = 0; t < sims; t++) { const k = need + n * 2; for (let i = 0; i < k; i++) { const j = i + Math.floor(R() * (D.length - i)); [D[i], D[j]] = [D[j], D[i]]; } const B = board.concat(D.slice(0, need)), me = best(hole.concat(B)); let r = 1; for (let q = 0; q < n && r; q++) { const v = best(B.concat(D[need + q * 2], D[need + q * 2 + 1])); if (v > me) r = 0; else if (v === me) r *= 0.5; } w += r; } return w / sims;
}
/** the three regulars. tight: folds. push: raises. bluff: lies. tell: what gives them away */
export const REGULARS = [
  { id: 'lou2', name: 'Big Earl', tight: 0.52, push: 0.35, bluff: 0.05, face: 'biker', tell: { strong: ['*stops chewing*', 'Mm.', '*looks at his chips*'], weak: ['Nice weather.', 'You from around here?', '*hums*'], ok: ['*shrugs*', 'Eh.', 'Hm.'] } },
  { id: 'gigi', name: 'Gigi', tight: 0.4, push: 0.6, bluff: 0.16, face: 'party', tell: { strong: ['Oh, whatever.', '*yawns*', 'Is it my turn?'], weak: ['I feel SO lucky!', 'Ooh, I love these!', 'You should fold, baby.'], ok: ['Hmm, okay.', 'Let me think.', 'Cute.'] } },
  { id: 'reverend', name: 'The Reverend', tight: 0.46, push: 0.45, bluff: 0.1, face: 'preacher', tell: { strong: ['The Lord provides.', '*smiles*', 'Bless you, child.'], weak: ['*wipes his forehead*', 'Forgive me.', '*checks his cards again*'], ok: ['Patience.', 'We shall see.', 'Amen.'] } },
];
export class Holdem {
  /** seat 0 is you. bb: big blind, stack: what everybody sits down with */
  constructor(R, bb, stack) { this.R = R; this.bb = bb; this.seats = [null, ...REGULARS].map((who) => ({ who, chips: stack, cards: [], in: 0, put: 0, out: false, all: false })); this.btn = 0; this.stack = stack; this.log = []; this.over = true; }
  get live() { return this.seats.filter((p) => !p.out); }
  get pot() { return this.seats.reduce((a, p) => a + p.put, 0); }
  pay(p, n) { n = Math.min(n, p.chips); p.chips -= n; p.in += n; p.put += n; if (!p.chips) p.all = true; return n; }
  deal() {
    this.deck = shuffle(pack(), this.R); this.board = []; this.over = false; this.win = null; this.log = []; for (const p of this.seats) { if (p.who && p.chips < this.bb * 8) p.chips = this.stack; Object.assign(p, { in: 0, put: 0, out: p.chips <= 0, all: false, said: null, moved: false, act: '' }); p.cards = p.out ? [] : [this.deck.pop(), this.deck.pop()]; }
    this.btn = this.after(this.btn); const sb = this.after(this.btn), bb = this.after(sb); this.pay(this.seats[sb], this.bb / 2); this.pay(this.seats[bb], this.bb); this.high = this.bb; this.step = this.bb; this.turn = this.after(bb); this.skip(); return this;
  }
  after(i) { for (let k = 1; k < 5; k++) { const q = (i + k) % 4; if (!this.seats[q].out) return q; } return i; }
  owed(p = this.seats[this.turn]) { return Math.min(p.chips, this.high - p.in); }
  /** the least and most a raise may bring the bet to */
  range(p = this.seats[this.turn]) { return { min: Math.min(p.in + p.chips, this.high + this.step), max: p.in + p.chips }; }
  /** what: fold, call (also check) or a number to raise to */
  act(what) {
    const p = this.seats[this.turn], owe = this.owed(p); p.moved = true; if (what === 'fold') { p.out = true; p.act = 'Folds'; } else if (what === 'call') { this.pay(p, owe); p.act = owe ? (p.all ? 'All in' : 'Calls') : 'Checks'; } else { const { min, max } = this.range(p), to = Math.max(min, Math.min(max, Math.round(what))); const up = to - this.high; if (up <= 0) { this.pay(p, owe); p.act = p.all ? 'All in' : 'Calls'; } else { if (up >= this.step) this.step = up; this.pay(p, to - p.in); this.high = to; p.act = p.all ? 'All in' : `Raises to $${to.toLocaleString('en-US')}`; for (const q of this.seats) if (q !== p) q.moved = false; } } this.log.push([this.turn, p.act]); if (this.live.length === 1) return this.finish(); this.turn = this.after(this.turn); this.skip();
  }
  /** pass over anybody who has nothing left to say; close the round when that is everybody */
  skip() { for (let k = 0; k < 5; k++) { const p = this.seats[this.turn]; if (!p.out && !p.all && (!p.moved || p.in < this.high)) { if (this.live.filter((q) => !q.all).length === 1 && p.in >= this.high) break; return; } this.turn = (this.turn + 1) % 4; } this.street(); }
  street() {
    for (const p of this.seats) { p.in = 0; p.moved = false; } this.high = 0; this.step = this.bb; if (this.board.length === 5) return this.finish(); this.deck.pop(); for (let i = this.board.length ? 1 : 3; i > 0; i--) this.board.push(this.deck.pop()); this.log.push([-1, ['', '', '', 'Flop', 'Turn', 'River'][this.board.length]]); if (this.live.filter((p) => !p.all).length < 2) return this.street(); this.turn = this.after(this.btn); this.skip();
  }
  /** side pots: everybody can only win from each other what they put in themselves */
  finish() {
    this.over = true; const L = this.live, won = this.seats.map(() => 0); if (L.length > 1) for (const p of L) p.score = best(p.cards.concat(this.board)); const put = this.seats.map((p) => p.put); for (;;) { const m = Math.min(...put.filter((v) => v > 0)); if (!Number.isFinite(m)) break; let pot = 0; const who = []; put.forEach((v, i) => { if (v > 0) { pot += m; put[i] -= m; if (!this.seats[i].out) who.push(i); } }); if (!who.length) { won[this.seats.indexOf(L[0])] += pot; continue; } const top = L.length > 1 ? Math.max(...who.map((i) => this.seats[i].score)) : 0, W = L.length > 1 ? who.filter((i) => this.seats[i].score === top) : who; for (const i of W) won[i] += pot / W.length; } this.seats.forEach((p, i) => { p.chips += won[i]; }); this.win = won; this.shown = L.length > 1;
  }
  /** what a regular does. Everybody gives something away before they do it, if you know them */
  think() {
    const p = this.seats[this.turn], W = p.who, R = this.R, n = this.live.length - 1, e = equity(p.cards, this.board, n, R, 90), fair = 1 / (n + 1), owe = this.owed(p), pot = this.pot, need = owe / Math.max(1, pot + owe), k = e / fair, lie = R() < W.bluff; p.eq = e; p.mood = k > 1.45 ? 'strong' : k < 0.85 ? 'weak' : 'ok'; if (lie) p.mood = 'weak';
    const { max } = this.range(p), deep = owe / Math.max(1, p.chips + owe), size = () => this.high + Math.max(this.step, Math.round((pot + owe) * (0.45 + R() * 0.45) / this.bb) * this.bb); if (lie && deep < 0.25) return Math.min(max, size());
    // a big bet usually means something, so weigh it: the more of the stack it costs, the better the hand has to be
    const want = need + deep * 0.16 + (W.tight - 0.4) * 0.2; if (owe && e < want) return e > want - 0.05 && R() < 0.4 && deep < 0.3 ? 'call' : 'fold'; if (k > 1.5 && R() < W.push + (k - 1.5) * 0.5 && deep < 0.7) return k > 2.4 && R() < 0.35 ? max : Math.min(max, size()); if (!owe && k > 1.15 && R() < W.push * 0.5) return Math.min(max, size()); return 'call';
  }
}

/* ---------- how the house treats you ---------- */
export const TIERS = [{ name: 'Guest', at: 0, max: 100 }, { name: 'Regular', at: 1500, max: 500, gift: 'Free drinks from now on' }, { name: 'High Roller', at: 12000, max: 2500, gift: 'A room upstairs and a present' }, { name: 'Whale', at: 60000, max: 10000, gift: 'They named a cocktail after you' }];
export const tierOf = (w) => TIERS.reduce((a, t, i) => (w >= t.at ? i : a), 0);
export const LADDER = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000];
