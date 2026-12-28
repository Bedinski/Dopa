// The part of the casino you play with one thumb. One panel for every game: the table on top, your bet in the middle, big
// buttons at the bottom, and never more than two taps to a wager. The rules are in games.js, the pictures in art.js.
import { clamp, rnd, money, TAU, view } from './util.js';
import { speak } from './moment.js';
import * as R from './games.js';
import { symbol, picture, cardEl, dieEl, gatorHead, canvas, word, disc } from './art.js';
import { DEAL } from './talk.js';
import { DOPE } from './drugs.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const short = (n) => (n >= 1000 ? `$${+(n / 1000).toFixed(1)}k` : `$${n}`), BUY = [500, 1000, 2500, 5000, 10000, 25000], roll = () => rnd();
const LANE = ['#ff5a4a', '#ffc83a', '#5fd08a', '#5fb0ff', '#ff7ad0', '#f4efe4'];

export class Tables {
  constructor(G) {
    this.G = G; const e = this.e = el('div'); e.id = 'table'; e.innerHTML = '<header><div><b></b><small></small></div><button class="cheat" hidden><span></span><i><u></u></i></button><button class="how" aria-label="Rules">?</button><button class="x" aria-label="Leave">&times;</button></header><div class="stage"></div><p class="msg"></p><div class="bet"><button aria-label="Less">&minus;</button><div><small></small><b></b></div><button aria-label="More">+</button></div><div class="acts"></div><div class="help"></div>'; document.querySelector('#ui').append(e);
    const q = (s) => e.querySelector(s); Object.assign(this, { stage: q('.stage'), msgE: q('.msg'), betE: q('.bet'), actsE: q('.acts'), helpE: q('.help'), cheatE: q('.cheat'), todo: [], speed: 1, eye: 0 }); new ResizeObserver(() => { this.box = null; }).observe(e); q('.x').onclick = () => this.leave(); q('.how').onclick = () => this.help(!this.helpE.classList.contains('on')); this.helpE.onclick = () => this.help(false); this.cheatE.onclick = () => this.cheat(); const [a, b] = this.betE.querySelectorAll('button'); a.onclick = () => this.step(-1); b.onclick = () => this.step(1); this.stage.addEventListener('click', () => { if (this.busy) this.speed = 4; });
  }
  /** what the house remembers about you */
  get S() { return (this.G.save.gator ||= { w: 0, net: 0, pot: 6000, bets: {}, free: 0, hold: 0 }); }
  get tier() { return R.tierOf(this.S.w); }
  get max() { return R.TIERS[this.tier].max; }
  get on() { return !!this.game; }

  /* ---------- sitting down and getting up ---------- */
  open(id, o = {}) {
    const G = this.G, P = G.sim.player; this.id = id; this.key = o.id || id; this.o = o; this.todo.length = 0; this.busy = false; this.speed = 1; this.sum = 0; this.rounds = 0; this.help(false); this.stage.replaceChildren(); this.stage.className = 'stage ' + id; this.say(''); this.ladder = R.LADDER.filter((n) => n <= this.max); this.bet = clamp(this.S.bets[this.key] || (this.max > 500 ? 100 : 25), this.ladder[0], this.max); this.label = 'Bet'; if (o.at) { P.x = o.at[0]; P.z = o.at[1]; P.h = o.h ?? Math.PI; P.vx = P.vz = 0; } G.mode('table'); G.audio.ui(); this.e.classList.add('on'); this.game = new GAMES[id](this, o); this.top(); this.fit(); this.game.idle(); this.talk('hi'); G.zoom = { x: o.look[0], z: o.look[1], k: id === 'slots' ? 0.4 : 0.48, up: 0, side: 0 }; this.aim();
  }
  /** keep the table in the part of the glass the panel leaves free */
  aim() { const Z = this.G.zoom; if (!Z || !this.on) return; const r = this.box ||= [this.e.offsetWidth, this.e.offsetHeight], wide = innerWidth > innerHeight; Z.up = wide ? 0 : r[1] / view.h / 2; Z.side = wide ? r[0] / view.w / 2 : 0; }
  fit() { const wide = innerWidth > innerHeight; this.e.classList.toggle('wide', wide); this.e.classList.toggle('low', view.h < 740); const w = wide && this.on ? this.e.offsetWidth : 0, L = document.documentElement.classList.contains('left'); this.G.ui.pad = [L ? w : 0, L ? 0 : w]; this.box = null; this.game?.fit?.(); }
  /** the cross in the corner. A hand you are in is played out at once, nobody loses money to a button */
  leave() { const G = this.G; if (!this.on) return; this.game.quit?.(); this.close(); G.mode('play'); G.audio.ui(); G.store(); }
  close() { const s = this.sum; this.game = null; this.todo.length = 0; this.e.classList.remove('on'); this.G.zoom = null; this.G.ui.pad = null; for (const q of this.G.ui.bub || []) q.t = Math.min(q.t, 1.2); if (this.rounds) this.G.xp(Math.min(30, 2 + this.rounds)); return s; }

  /* ---------- small things every game uses ---------- */
  after(t, f) { this.todo.push([t, f]); }
  tick(dt) { if (!this.on) return; this.aim(); this.eye = Math.max(0, this.eye - dt * 0.006); let k = dt * this.speed; if (this.G.fast) k = dt; for (let i = 0; i < this.todo.length; i++) this.todo[i][0] -= k; for (;;) { const i = this.todo.findIndex((q) => q[0] <= 0); if (i < 0) break; this.todo.splice(i, 1)[0][1](); if (!this.on) return; } this.game.tick?.(k); if (this.eyeS !== (this.eyeS = Math.round(this.eye * 40))) this.eyeBar(); }
  top() { const [b, s] = this.e.querySelectorAll('header b, header small'); b.textContent = this.game.name; s.textContent = `${money(this.G.funds)}${this.sum ? `  ${this.sum > 0 ? '+' : '−'}${money(Math.abs(this.sum))}` : ''}`; s.className = this.sum > 0 ? 'up' : ''; }
  say(t, c = '') { this.msgE.textContent = this.G.ui.w(t); this.msgE.className = 'msg ' + c; }
  /** something the dealer cannot keep to themselves */
  talk(k, p = 0.8) { const G = this.G, D = this.o.npc, L = DEAL[this.id]?.[k] || DEAL.all[k]; if (!D || D.gone || !L || rnd() > p || G.sim.t + this.rounds < (this.hush || 0)) return; G.ui.say(D, speak(G, L), 2.6); }
  acts(L) { this.actsE.replaceChildren(...L.filter(Boolean).map((a) => { const b = el('button', a.cls || '', a.t); if (a.sub) b.append(el('small', '', this.G.ui.w(a.sub))); b.disabled = !!a.no; b.onclick = () => { if (a.no) return; this.G.audio.ui(); a.fn(); }; return b; })); this.actsE.dataset.n = this.actsE.children.length; this.cheatShow(); }
  /** the bet row. false hides it */
  bets(on = true, label = 'Bet', list) { this.betE.classList.toggle('off', !on); this.label = label; this.list = list || this.ladder; if (list && !list.includes(this.bet)) this.bet = list.filter((n) => n <= Math.max(this.G.funds, list[0])).pop(); this.betE.querySelector('small').textContent = label; this.betE.querySelector('b').textContent = money(this.bet); const [a, , b] = this.betE.children; a.disabled = this.bet <= this.list[0]; b.disabled = this.bet >= this.list[this.list.length - 1]; }
  step(d) { const L = this.list, i = L.indexOf(this.bet), n = L[clamp((i < 0 ? 0 : i) + d, 0, L.length - 1)]; if (n === this.bet) return; this.bet = n; this.S.bets[this.key] = n; this.G.audio.click(); this.bets(true, this.label, this.list); this.game.wager?.(); if (n === this.max && d > 0 && this.tier < 3 && !this.list.includes(BUY[0])) this.say(`Table limit. ${R.TIERS[this.tier + 1].name}s bet more`); }
  /** money down. False when you have not got it */
  stake(n) { const G = this.G; if (G.funds < n) { G.audio.click(); this.say('You cannot cover that', 'bad'); G.buzz([30, 40, 30]); return false; } G.pay(n); this.sum -= n; this.wagered(n); this.top(); return true; }
  /** the house keeps score of what you put down, and is nicer to people who put down a lot */
  wagered(n) { const S = this.S, t = this.tier; S.w += n; if (this.tier > t) { const T = R.TIERS[this.tier]; this.ladder = R.LADDER.filter((q) => q <= this.max); this.after(1.6, () => { this.G.pop(T.name, null, 'hot'); this.G.audio.win(); }); this.G.score?.gift(this.tier); } }
  /** winnings go straight to the bank. The house washes it for you */
  back(n) { n = Math.round(n); if (n <= 0) return; this.G.save.bank += n; this.sum += n; this.top(); }
  /** end of a round: put is what it cost, n what came back */
  done(n, put, text) {
    n = Math.round(n); const G = this.G, S = this.S, w = n - put; this.busy = false; this.speed = 1; this.rounds++; this.back(n); S.net += w; S.best = Math.max(S.best || 0, w); this.eye = Math.max(0, this.eye - 0.05); if (w > 0) { const k = n / put; this.say(text || `You win ${money(w)}`, k >= 8 ? 'good big' : 'good'); if (k >= 8) { G.audio.win(); G.buzz([30, 40, 60]); this.rain(k >= 20 ? 40 : 22); } else { G.audio.cash(k > 3); G.buzz(20); } this.talk(k >= 8 ? 'big' : 'win', k >= 8 ? 1 : 0.45); G.daily('bet'); if (w >= 1000) G.daily('bigwin'); } else if (n > 0) { this.say(text || (w ? `${money(n)} back` : 'Push. Your money back')); G.audio.click(); } else { this.say(text || 'The house wins', 'bad'); G.audio.thud(undefined, 0, 0.4); this.talk('lose', 0.35); }
    if (G.funds < this.list?.[0] && this.id !== 'poker') this.talk('broke', 1); this.S.bets[this.key] = this.bet; G.store();
  }
  /** coins, all over the panel */
  rain(n) { const f = el('div', 'rain'); for (let i = 0; i < n; i++) { const c = el('i'); c.style.cssText = `left:${(rnd() * 100).toFixed(0)}%;animation-delay:${(rnd() * 0.7).toFixed(2)}s;animation-duration:${(0.9 + rnd() * 0.8).toFixed(2)}s`; f.append(c); } this.e.append(f); setTimeout(() => f.remove(), 2600); }
  help(on) { this.helpE.classList.toggle('on', on); if (on && this.game) { this.helpE.replaceChildren(...[].concat(this.game.rules())); this.G.audio.ui(); } }

  /* ---------- not playing fair ---------- */
  cheatShow() { const c = this.game?.trick?.(), b = this.cheatE; b.hidden = !c; if (c) b.firstChild.textContent = c; this.eyeBar(); }
  eyeBar() { this.cheatE.querySelector('u').style.transform = `scaleX(${this.eye.toFixed(2)})`; this.cheatE.classList.toggle('hot', this.eye > 0.55); }
  /** the more money on the table, the more people are looking at your hands */
  cheat() {
    const G = this.G, C = this.game?.trick?.(); if (!C) return; if (!this.S.told) { this.S.told = 1; this.say('The red bar is how hard they are watching', 'bad'); } if (this.game.cheat() === false) return; const n = this.game.risk?.() ?? this.bet; this.eye += (G.sim.tier > 6 ? 0.5 : 1) * clamp(0.2 + Math.log10(Math.max(10, n) / 10) * 0.14, 0.2, 0.7) * (G.sim.dope?.world < 1 ? 0.7 : 1); G.audio.swish(); G.buzz(15); this.eyeBar(); if (this.eye < 1) { if (this.eye > 0.5) this.talk('eye', 0.9); this.cheatShow(); return; }
    this.eye = 0.3; this.say('They saw that', 'bad'); G.audio.star(2); G.buzz([60, 40, 60]); this.todo.length = 0; this.busy = true; this.acts([]); const n0 = n; this.after(0.8, () => { this.game.forfeit?.(); this.close(); G.mode('play'); G.store(); G.score?.cheated(n0); });
  }
}

/* ---------- slot machines ---------- */
class Slots {
  constructor(T, o) {
    this.T = T; this.id = o.id; this.M = R.SLOTS[o.id]; this.name = this.M.name; this.free = 0; this.won = 0; this.K = Object.keys(this.M.S); T.stage.style.setProperty('--c', '#' + this.M.c.toString(16).padStart(6, '0')); this.potE = el('div', 'pot'); this.reelsE = el('div', 'reels'); this.lineE = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.lineE.setAttribute('viewBox', '0 0 300 300'); this.lineE.setAttribute('preserveAspectRatio', 'none');
    this.strips = [0, 1, 2].map(() => { const r = el('div', 'reel'), s = el('div', 'strip'); r.append(s); this.reelsE.append(r); return s; }); this.reelsE.append(this.lineE); T.stage.append(this.potE, this.reelsE); this.cells = [0, 1, 2].map(() => [0, 1, 2].map(() => rnd.pick(this.K))); this.strips.forEach((s, i) => this.fill(s, this.cells[i])); this.pot();
  }
  cell(k) { const c = el('span'); c.style.backgroundImage = `url(${picture(k)})`; return c; }
  fill(s, L) { s.replaceChildren(...L.map((k) => this.cell(k))); s.style.transition = 'none'; s.style.transform = 'none'; }
  pot() { const T = this.T; this.potE.textContent = this.free ? `Free spins ${this.free}` : this.M.pot ? `Jackpot ${money(T.S.pot * this.share)}` : this.M.line; }
  /** a small bet wins a small slice of the jackpot */
  get share() { return Math.min(1, this.T.bet / 100); }
  wager() { this.pot(); }
  idle() { const T = this.T; T.bets(true); T.acts([{ t: this.auto ? 'Stop' : 'Auto', cls: 'alt', fn: () => { this.auto = !this.auto; this.auto ? this.spin() : this.idle(); } }, { t: 'Spin', cls: 'go', fn: () => this.spin() }]); }
  spin() {
    const T = this.T, G = T.G, free = this.free > 0; if (T.busy) return; if (!free) { if (!T.stake(T.bet)) { this.auto = false; return this.idle(); } this.won = 0; this.stake = T.bet; if (this.M.pot) T.S.pot += T.bet * 0.02; } else this.free--; T.busy = true; this.pot(); T.say(free ? `Won so far ${money(this.won)}` : ''); this.lineE.replaceChildren(); let r; do r = R.pull(this.id, roll); while (this.rig && !(r.win >= 1 || r.free) && r.win < 12); this.rig = false; if (this.next) { r = this.next; this.next = null; } this.r = r; T.betE.classList.add('off'); T.acts([{ t: this.auto ? 'Stop' : 'Skip', cls: 'alt', fn: () => { if (this.auto) { this.auto = false; T.actsE.firstChild.textContent = 'Skip'; } else T.speed = 4; } }]);
    this.strips.forEach((s, i) => { const n = 12 + i * 6, L = [...r.cells[i], ...Array.from({ length: n }, () => rnd.pick(this.K)), ...this.cells[i]]; s.replaceChildren(...L.map((k) => this.cell(k))); s.style.transition = 'none'; s.style.transform = `translateY(${-(n + 3) / (n + 6) * 100}%)`; void s.offsetWidth; const t = 0.62 + i * 0.26; s.style.transition = `transform ${t}s cubic-bezier(.2,.55,.3,1.06)`; s.style.transform = 'translateY(0)'; T.after(t, () => { this.fill(s, r.cells[i]); G.audio.clank(undefined, 0, 0.16); G.buzz(8); }); }); this.cells = r.cells; T.after(1.24, () => this.land());
  }
  land() {
    const T = this.T, G = T.G, r = this.r; let n = Math.round(r.win * this.stake * (this.inFree ? this.M.mul : 1)); r.wins.forEach(([i]) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); p.setAttribute('points', R.LINES[i].map((y, x) => `${x * 100 + 50},${y * 100 + 50}`).join(' ')); this.lineE.append(p); R.LINES[i].forEach((y, x) => this.strips[x].children[y].classList.add('hit')); }); if (r.free) r.cells.forEach((c, x) => c.forEach((k, y) => k === 'gator' && this.strips[x].children[y].classList.add('hit')));
    if (r.pot) { const j = Math.round(T.S.pot * Math.min(1, this.stake / 100)); n += j; T.S.pot = Math.max(5000, T.S.pot - j); G.ui.pop('Jackpot', j, 'hot'); G.respect(20); G.audio.win(); T.rain(60); } this.won += n; if (r.free) { this.free += r.free; this.inFree = true; G.audio.loot(3); T.say(`${r.free} free spins, double pay`, 'good big'); G.buzz([20, 30, 20, 30, 60]); } else if (this.inFree && n) T.say(`+${money(n)}`, 'good'); T.busy = false; T.speed = 1; this.pot(); if (this.free) { T.after(r.free ? 1.5 : n ? 0.8 : 0.35, () => this.spin()); return; }
    this.inFree = false; const w = this.won; T.done(w, this.stake, w > this.stake ? `You win ${money(w - this.stake)}` : w ? `${money(w)} back` : 'Nothing'); this.pot(); if (this.auto && T.G.funds >= T.bet && w < this.stake * 8) { this.auto = true; T.after(w ? 0.9 : 0.45, () => this.auto && this.spin()); T.acts([{ t: 'Stop', cls: 'alt', fn: () => { this.auto = false; this.idle(); } }]); } else { this.auto = false; this.idle(); }
  }
  quit() { const T = this.T; if (!T.busy && !this.free) return; let n = 0; if (T.busy) { const r = this.r; n += r.win * this.stake * (this.inFree ? this.M.mul : 1) + (r.pot ? T.S.pot * Math.min(1, this.stake / 100) : 0); if (r.pot) T.S.pot = 5000; this.free += r.free; } while (this.free > 0) { this.free--; const r = R.pull(this.id, roll); n += r.win * this.stake * this.M.mul; this.free += r.free; } T.busy = false; T.back(this.won + n); T.S.net += this.won + n - this.stake; }
  trick() { return !this.T.busy && !this.free && !this.rig ? 'Magnet' : null; }
  cheat() { this.rig = true; this.T.say('The next spin cannot lose', 'good'); }
  rules() { const D = el('div', 'pays'); for (const k of this.K.filter((q) => this.M.S[q][1]).sort((a, b) => this.M.S[b][1] - this.M.S[a][1])) { const r = el('div'); r.append(Object.assign(new Image(), { src: picture(k) }), el('b', '', `×${+(this.M.S[k][1] / 5).toFixed(1)}`)); D.append(r); } const L = [el('h3', '', 'Three in a row, five lines')]; L.push(D); if (this.M.free) L.push(el('p', '', 'Three gators anywhere: eight free spins at double pay.')); if (this.M.pot) L.push(el('p', '', 'Three golden gators on the middle row take the jackpot. Bet $100 or more for all of it.')); L.push(el('p', '', 'Wild stands for anything.')); return L; }
}

/* ---------- blackjack ---------- */
class Blackjack {
  constructor(T) { this.T = T; this.name = 'Blackjack'; this.B = new R.Blackjack(roll); this.seen = 0; this.dE = el('div', 'hand dealer'); this.pE = el('div', 'hands'); T.stage.append(this.dE, this.pE); this.dE.append(cardEl(null, 0), cardEl(null, 1)); this.pE.append(el('div', 'hand')); this.pE.firstChild.append(cardEl(null, 0), cardEl(null, 1)); }
  idle() { const T = this.T; T.bets(true); T.acts([{ t: 'Deal', cls: 'go', fn: () => this.deal() }]); }
  deal() { const T = this.T, B = this.B; if (T.busy || !T.stake(T.bet)) return; this.seen = 0; this.dseen = 0; this.peek = false; this.dealt = 1; B.deal(T.bet); T.bets(false); T.busy = true; T.acts([]); T.say(B.new ? 'New cards' : ''); this.draw(true); for (let i = 0; i < 4; i++) T.after(0.12 * i, () => T.G.audio.swish()); T.after(0.62, () => { T.busy = false; if (B.on) this.ask(); else this.finish(); }); }
  ask() {
    const T = this.T, B = this.B, c = B.can(), h = B.hand, x = h.bet, rich = T.G.funds >= x; this.draw(); const go = (f, cost) => () => { if (T.busy || !B.on || (cost && !T.stake(x))) return; const was = B.i; f.call(B); T.G.audio.swish(); this.draw(); if (B.on) { if (B.i !== was) { T.busy = true; T.after(0.45, () => { T.busy = false; this.ask(); }); } else this.ask(); } else this.finish(); };
    T.acts([{ t: 'Hit', cls: 'go', fn: go(B.hit) }, { t: 'Stand', cls: 'go alt', fn: go(B.stand) }, c.double && { t: 'Double', sub: money(x), cls: 'mid', no: !rich, fn: go(B.double, true) }, c.split && { t: 'Split', sub: money(x), cls: 'mid', no: !rich, fn: go(B.split, true) }]); if (this.peek) this.hint();
  }
  /** the dealer turns over, one card at a time */
  finish() { const T = this.T, B = this.B; T.busy = true; T.acts([]); let n = 1; const next = () => { n++; this.draw(false, n); T.G.audio.swish(); if (n < B.dealer.length) T.after(0.5, next); else T.after(0.45, () => this.settle()); }; T.after(0.45, next); }
  settle() { const T = this.T, B = this.B, H = B.hands, one = H.length === 1 && H[0], bj = H.some((h) => h.res === 'blackjack'); this.draw(false, 9, true); T.done(B.back, B.put, bj ? `Blackjack! ${money(B.back - B.put)}` : one?.res === 'bust' ? 'Bust' : B.back > B.put && R.total(B.dealer).n > 21 ? `Dealer busts. You win ${money(B.back - B.put)}` : undefined); this.idle(); }
  draw(all, shown = 1, res) {
    const B = this.B, D = B.dealer, up = this.peek ? 9 : shown; this.dE.replaceChildren(...D.slice(0, Math.max(2, Math.min(shown, D.length))).map((c, i) => { const e = cardEl(i < up || i === 0 ? c : null, all ? i * 2 + 1 : 0); if (i >= this.dseen || (i === 1 && shown === 2 && !this.peek)) e.classList.add('new'); return e; })); this.dseen = Math.max(2, Math.min(shown, D.length)); this.dE.append(el('em', '', shown > 1 || this.peek ? R.total(D.slice(0, Math.max(this.peek ? 2 : 0, Math.min(shown, D.length)))).n : R.total([D[0]]).n)); this.dE.append(el('q', '', 'Dealer'));
    this.pE.dataset.n = B.hands.length; this.pE.replaceChildren(...B.hands.map((h, k) => { const e = el('div', 'hand' + (B.on && k === B.i && B.hands.length > 1 ? ' now' : '')); h.cards.forEach((c, i) => { const q = cardEl(c, all ? i * 2 : 0); if (i >= (h.seen || 0)) q.classList.add('new'); e.append(q); }); h.seen = h.cards.length; const t = R.total(h.cards); e.append(el('em', res ? h.res : '', res && h.res !== 'push' ? { win: 'Win', blackjack: '3:2', lose: 'Lose', bust: 'Bust' }[h.res] : (t.soft && B.on && t.n < 21 ? 'A/' : '') + t.n)); return e; }));
  }
  hint() { const B = this.B, w = R.total(B.dealer).n; this.T.say(`Dealer has ${w}. ${w > 16 ? (R.total(B.hand.cards).n > w ? 'Stand' : 'Hit') : w > 11 ? 'Stand' : { hit: 'Hit', stand: 'Stand', double: 'Double', split: 'Split' }[R.book(B.hand.cards, B.dealer[0], B.can())]}`, 'good'); }
  trick() { return this.B.on && !this.T.busy && !this.peek ? 'Peek' : null; }
  cheat() { this.peek = true; this.draw(); this.hint(); }
  risk() { return this.B.hands.reduce((a, h) => a + h.bet, 0); }
  quit() { const B = this.B, T = this.T; if (B.on) { while (B.on) B.stand(); T.back(B.back); T.S.net += B.back - B.put; } else if (T.busy && this.dealt && B.back !== undefined && T.actsE.children.length === 0) T.back(B.back); }
  rules() { return [el('h3', '', 'Get closer to 21 than the dealer'), el('p', '', 'Over 21 loses. Faces are 10, aces are 1 or 11.'), el('p', '', 'An ace and a ten right away pays 3 to 2. The dealer draws to 17.'), el('p', '', 'Double: one more card for twice the money. Split: two equal cards become two hands.')]; }
}

/* ---------- roulette ---------- */
class Roulette {
  constructor(T) { this.T = T; this.name = 'Roulette'; this.bets = {}; this.order = []; this.last = []; this.page = 0; this.board = el('div', 'board'); this.c = canvas(420); this.c.className = 'wheelc'; this.hist = el('div', 'hist'); T.stage.append(this.hist, this.board, this.c); this.w = 0; this.draw(); }
  cells(L, cls) { const d = el('div', cls); for (const k of L) { const [t] = R.SPOTS[k], n = /^n/.test(k) ? +k.slice(1) : null, b = el('button', (k === 'red' || R.RED.has(n) ? 'r' : k === 'black' || n > 0 ? 'b' : n === 0 ? 'g' : '') + (this.bets[k] ? ' put' : ''), t); if (n === null) b.append(el('small', '', `×${R.SPOTS[k][1]}`)); if (this.bets[k]) b.append(el('em', '', short(this.bets[k]))); b.onclick = () => this.put(k); d.append(b); } return d; }
  draw() { this.board.replaceChildren(...(this.page ? [this.cells(Array.from({ length: 37 }, (_, i) => 'n' + i), 'nums')] : [this.cells(['red', 'black'], 'two'), this.cells(['odd', 'even', 'low', 'high'], 'four'), this.cells(['d1', 'd2', 'd3'], 'three')])); this.hist.replaceChildren(...this.last.slice(-7).map((n) => el('i', R.RED.has(n) ? 'r' : n ? 'b' : 'g', n)), Object.assign(el('button', '', this.page ? 'Colours' : 'Numbers'), { onclick: () => { this.page ^= 1; this.T.G.audio.ui(); this.draw(); } })); }
  get total() { return Object.values(this.bets).reduce((a, b) => a + b, 0); }
  put(k) { const T = this.T; if (T.busy) return; if (this.total + T.bet > T.G.funds) { T.say('You cannot cover that', 'bad'); T.G.audio.click(); return; } this.bets[k] = (this.bets[k] || 0) + T.bet; this.order.push([k, T.bet]); T.G.audio.clank(undefined, 0, 0.12); T.G.buzz(8); this.draw(); this.idle(); }
  idle() { const T = this.T, n = this.total, prev = this.prev && Object.values(this.prev).reduce((a, b) => a + b, 0); T.bets(true, 'Chip'); T.acts([n ? { t: 'Undo', cls: 'alt', fn: () => { const [k, v] = this.order.pop(); if ((this.bets[k] -= v) <= 0) delete this.bets[k]; this.draw(); this.idle(); } } : prev ? { t: 'Same again', cls: 'alt', no: prev > T.G.funds, sub: money(prev), fn: () => { this.bets = { ...this.prev }; this.order = Object.entries(this.prev); this.draw(); this.idle(); } } : null, { t: 'Spin', cls: 'go', sub: n ? money(n) : 'Tap red or black first', no: !n, fn: () => this.spin() }]); }
  spin() { const T = this.T; if (T.busy || !T.stake(this.total)) return; T.busy = true; this.n = this.next ?? R.spin(roll); this.next = null; if (this.rig) { this.rig = false; let b = -1; const best = R.WHEEL.reduce((a, n) => { const v = R.paid(this.bets, n); return v > b ? ((b = v), n) : a; }, 0); if (rnd() < 0.75) { const L = R.WHEEL.filter((n) => R.paid(this.bets, n) === b); this.n = b > this.total * 6 ? (rnd() < 0.3 ? best : this.n) : rnd.pick(L); } } this.prev = { ...this.bets }; T.bets(false); T.acts([{ t: 'Skip', cls: 'alt', fn: () => { T.speed = 4; } }]); T.say('No more bets'); T.stage.classList.add('spin'); this.t = 0; this.dur = 3.4; this.a0 = rnd() * TAU; this.k = -1; T.G.audio.whoosh(); }
  tick(dt) {
    const T = this.T; if (this.t === undefined) return; this.t += dt; const u = clamp(this.t / this.dur, 0, 1), i = R.WHEEL.indexOf(this.n), slice = TAU / 37; this.w = this.a0 + this.t * 0.9; const end = this.a0 + this.dur * 0.9 + (i + 0.5) * slice, a = end - TAU * 5 * (1 - u) ** 2.2 * -1, r = u < 0.72 ? 0.93 : 0.93 - 0.2 * Math.min(1, (u - 0.72) / 0.2) + Math.abs(Math.sin((u - 0.72) * 40)) * 0.05 * (1 - u); this.paint(u < 1 ? a : this.w + (i + 0.5) * slice, r); const q = Math.floor(a / slice / 3); if (q !== this.k && u < 0.95) { this.k = q; T.G.audio.tick(); } if (u < 1 || this.ended) { if (this.ended && this.t > this.dur + 1.1) { this.t = undefined; this.ended = false; T.stage.classList.remove('spin'); this.draw(); this.idle(); } return; }
    this.ended = true; this.last.push(this.n); const back = R.paid(this.bets, this.n), put = this.total, n = this.n; this.bets = {}; this.order = []; T.done(back, put, `${n} ${n ? (R.RED.has(n) ? 'red' : 'black') : 'green'}${back > put ? `. You win ${money(back - put)}` : back ? `. ${money(back)} back` : ''}`);
  }
  paint(ball, r) { const g = this.c.getContext('2d'); g.clearRect(0, 0, 420, 420); turned(g, 'roulette', 420, 210, 210, this.w, drawRoulette); disc(g, 210 + Math.cos(ball) * 194 * r, 210 + Math.sin(ball) * 194 * r, 10, 'rgba(0,0,0,.4)'); disc(g, 208.5 + Math.cos(ball) * 194 * r, 208 + Math.sin(ball) * 194 * r, 9, '#fff'); }
  trick() { return !this.T.busy && this.total && !this.rig ? 'Magnet' : null; }
  cheat() { this.rig = true; this.T.say('Magnet on. The ball likes your bets', 'good'); }
  risk() { return this.total; }
  quit() { const T = this.T; if (this.t === undefined || this.ended) return; const b = R.paid(this.bets, this.n); T.back(b); T.S.net += b - this.total; }
  forfeit() { this.bets = {}; }
  rules() { return [el('h3', '', 'Guess where the ball lands'), el('p', '', this.T.G.ui.w('Tap a spot to put your chip on it. Tap again for more.')), el('p', '', 'Colors, odd, even and halves double your money. Thirds pay three times. A single number pays 36 times.'), el('p', '', 'Zero is green, and it belongs to the house.')]; }
}

/* ---------- dice ---------- */
class Dice {
  constructor(T) { this.T = T; this.name = 'Dice'; this.bets = {}; this.point = 0; this.dE = el('div', 'dice'); this.dE.append(dieEl(4), dieEl(3)); this.pt = el('div', 'point'); this.board = el('div', 'board dicebets'); T.stage.append(this.dE, this.pt, this.board); this.draw(); }
  get total() { return Object.values(this.bets).reduce((a, b) => a + b, 0); }
  draw() {
    this.pt.textContent = this.point ? `Roll ${this.point} before 7` : 'First roll: 7 or 11 wins'; this.pt.classList.toggle('on', !!this.point); const p = this.point, side = this.bets.pass ? 'pass' : this.bets.dont ? 'dont' : null;
    this.board.replaceChildren(...Object.entries(R.DICE).map(([k, [t, sub]]) => { const line = k === 'pass' || k === 'dont', odds = p && line && side === k, no = p && line && !odds, v = (this.bets[k] || 0) + (odds ? this.bets.odds || 0 : 0), b = el('button', (v ? 'put' : '') + (no ? ' no' : ''), t); b.append(el('small', '', odds ? `Add fair odds, ${k === 'pass' ? { 4: '2 to 1', 5: '3 to 2', 6: '6 to 5' }[p > 7 ? 14 - p : p] : { 4: '1 to 2', 5: '2 to 3', 6: '5 to 6' }[p > 7 ? 14 - p : p]}` : sub)); if (v) b.append(el('em', '', short(v))); b.onclick = () => !no && this.put(odds ? 'odds' : k); return b; }));
  }
  put(k) { const T = this.T; if (T.busy) return; const n = T.bet, top = k === 'odds' ? (this.bets.pass || this.bets.dont) * 3 : T.max * 2; if ((this.bets[k] || 0) + n > top) return T.say(k === 'odds' ? 'Three times your bet, no more' : 'Table limit', 'bad'); if (k === 'pass' && this.bets.dont) { T.back(this.bets.dont); delete this.bets.dont; } if (k === 'dont' && this.bets.pass) { T.back(this.bets.pass); delete this.bets.pass; } if (!T.stake(n)) return; this.bets[k] = (this.bets[k] || 0) + n; T.G.audio.clank(undefined, 0, 0.12); T.G.buzz(8); this.draw(); this.idle(); }
  idle() { const T = this.T, n = this.total; T.bets(true, 'Chip'); T.acts([n && !this.point ? { t: 'Take back', cls: 'alt', fn: () => { T.back(n); this.bets = {}; this.draw(); this.idle(); } } : null, { t: 'Roll', cls: 'go', sub: n ? `${money(n)} on the table` : `${money(T.bet)} on Pass`, fn: () => this.roll() }]); }
  roll() {
    const T = this.T, G = T.G; if (T.busy) return; if (!this.total) { if (!T.stake(T.bet)) return; this.bets.pass = T.bet; this.draw(); } T.busy = true; T.bets(false); T.acts([]); T.say(''); const d = this.next || this.throw(); this.next = null; this.dE.className = 'dice go'; for (let i = 0; i < 7; i++) T.after(i * 0.12, () => { this.show([rnd.int(1, 6), rnd.int(1, 6)]); if (i % 2 === 0) G.audio.clank(undefined, 0, 0.2); }); T.after(0.9, () => { this.dE.className = 'dice'; this.show(d); G.audio.clank(undefined, 0, 0.4); G.buzz(15); this.land(d); });
  }
  /** loaded: the numbers you need come up more often than they should */
  throw() { const good = ([a, b]) => { const r = R.throwDice(this.bets, this.point, [a, b]), v = Object.values(r.out); return v.length ? v.reduce((x, y) => x + y, 0) > this.total * 0.99 : false; }; let d = R.roll(roll); if (this.rig) { this.rig = false; for (let i = 0; i < 9 && !good(d); i++) d = R.roll(roll); } return d; }
  show(d) { this.dE.replaceChildren(dieEl(d[0]), dieEl(d[1])); }
  land(d) {
    const T = this.T, r = R.throwDice(this.bets, this.point, d); let put = 0, back = 0; for (const k in r.out) { put += this.bets[k]; back += r.out[k]; delete this.bets[k]; } this.point = r.next; const won = back - put; this.draw(); if (put) T.done(back, put, `${r.n}${r.pass === 'lose' && this.was ? ', seven out' : ''}. ${won > 0 ? `You win ${money(won)}` : back ? `${money(back)} back` : 'Gone'}`); else { T.busy = false; T.say(this.point ? `${r.n}. Now roll ${this.point} again` : String(r.n)); T.talk('roll', 0.3); } this.was = this.point; if (this.point && !this.bets.pass && !this.bets.dont && !Object.keys(this.bets).length) this.point = 0; this.draw(); this.idle();
  }
  trick() { return !this.T.busy && this.total && !this.rig ? 'Loaded dice' : null; }
  cheat() { this.rig = true; this.T.say('These dice know what to do', 'good'); }
  risk() { return this.total; }
  /** walk away mid-roll and the bets are settled on what comes up */
  quit() { const T = this.T; let g = 0; while (this.total && this.point && g++ < 60) { const r = R.throwDice(this.bets, this.point, R.roll(roll)); for (const k in r.out) { T.back(r.out[k]); delete this.bets[k]; } this.point = r.next; } if (this.total) T.back(this.total); this.bets = {}; }
  forfeit() { this.bets = {}; }
  rules() { return [el('h3', '', 'Bet on what two dice will do'), el('p', '', 'Pass: a first roll of 7 or 11 doubles your bet. 2, 3 and 12 lose. Anything else must come up again before a 7.'), el('p', '', "Don't pass is the other side of that bet."), el('p', '', 'Field and Any seven are settled on every single roll.')]; }
}

/* ---------- poker ---------- */
class Poker {
  constructor(T, o) { this.T = T; this.name = "Hold'em"; this.o = o; this.oE = el('div', 'seats'); this.mE = el('div', 'mid'); this.meE = el('div', 'me'); T.stage.append(this.oE, this.mE, this.meE); this.K = null; if (T.S.hold) { T.G.save.bank += T.S.hold; T.S.hold = 0; T.top(); } }
  get list() { const T = this.T; return BUY.filter((n) => n <= Math.max(1000, T.max * 10)); }
  idle() { const T = this.T; if (!this.K) { T.bets(true, 'Sit down with', this.list); this.lobby(); T.acts([{ t: 'Sit down', cls: 'go', fn: () => this.sit() }]); } }
  wager() { this.lobby(); }
  lobby() { this.oE.replaceChildren(...R.REGULARS.map((w) => { const d = el('div', 'seat'); d.append(this.face(w), el('b', '', w.name)); return d; })); this.mE.replaceChildren(el('p', '', `Blinds ${money(this.T.bet / 100)} and ${money(this.T.bet / 50)}`)); this.meE.replaceChildren(); }
  face(w) { const f = this.T.G.ui.faces?.[w.face], i = f ? Object.assign(new Image(), { src: f }) : el('i', 'face', w.name.replace('The ', '')[0]); i.style.setProperty('--f', { biker: '#b8653f', party: '#c84f9a', preacher: '#4f7ab8' }[w.face]); return i; }
  sit() { const T = this.T, n = T.bet; if (T.G.funds < n) { T.G.audio.click(); return T.say('You cannot cover that', 'bad'); } T.G.pay(n); T.sum -= n; this.K = new R.Holdem(roll, n / 50, n); this.stake = n; T.S.hold = n; T.top(); this.hand(); }
  hand() { const T = this.T, K = this.K; K.deal(); this.peek = null; T.bets(false); T.busy = true; T.say(''); T.acts([]); for (let i = 0; i < 4; i++) T.after(i * 0.1, () => T.G.audio.swish()); this.draw(true); T.after(0.6, () => this.next()); }
  next() { const T = this.T, K = this.K; this.draw(); if (K.over) return this.end(); if (K.turn === 0) { T.busy = false; return this.ask(); } T.busy = true; T.acts([]); const p = K.seats[K.turn], what = K.think(), W = p.who, pots = K.board.length; if (rnd() < 0.55) { p.said = rnd.pick(W.tell[p.mood]); const n = T.o.seats?.[K.turn - 1]; if (n) T.G.ui.say(n, p.said, 2.2); } this.draw(); T.after(0.62, () => { K.act(what); if (what === 'fold') T.G.audio.swish(); else T.G.audio.clank(undefined, 0, 0.12); if (K.board.length !== pots) this.street(); this.next(); }); }
  street() { for (let i = 0; i < 3; i++) this.T.after(i * 0.08, () => this.T.G.audio.swish()); }
  ask() {
    const T = this.T, K = this.K, p = K.seats[0], owe = K.owed(p), { min, max } = K.range(p), can = max > K.high && K.live.some((q) => q !== p && !q.all); const act = (w) => () => { const n = K.board.length; K.act(w); T.G.audio.clank(undefined, 0, 0.14); T.busy = true; if (K.board.length !== n) this.street(); this.next(); }; const name = p.out ? '' : this.best(); T.say(name); T.G.buzz(10);
    const sizes = () => { const pot = K.pot + owe, L = [['Small', min], ['Half pot', K.high + pot / 2], ['Pot', K.high + pot]].map(([t, v]) => [t, Math.min(max, Math.max(min, Math.round(v / K.bb) * K.bb))]).filter(([, v], i, a) => v < max && a.findIndex((q) => q[1] === v) === i); T.acts([{ t: 'Back', cls: 'alt', fn: () => this.ask() }, ...L.map(([t, v]) => ({ t, sub: money(v), cls: 'mid', fn: act(v) })), { t: 'All in', sub: money(max), cls: 'hot', fn: act(max) }]); };
    T.acts([{ t: 'Fold', cls: 'alt', no: !owe, fn: act('fold') }, { t: owe ? (owe >= p.chips ? 'All in' : 'Call') : 'Check', sub: owe ? money(owe) : '', cls: 'go', fn: act('call') }, can && { t: 'Raise', cls: 'go alt', fn: sizes }]);
  }
  best() { const p = this.K.seats[0]; return p.cards.length ? R.handName(p.cards.concat(this.K.board)) : ''; }
  end() {
    const T = this.T, K = this.K, p = K.seats[0], w = Math.round(K.win[0]), put = p.put; this.draw(false, true); T.wagered(put); const W = K.win.map((v, i) => [v, i]).filter(([v, i]) => v > 0 && !K.seats[i].out), top = W.sort((a, b) => b[0] - a[0])[0]?.[1], who = top ? K.seats[top].who.name : 'You', with_ = K.shown && top !== undefined ? ` with ${R.handName(K.seats[top].cards.concat(K.board)).toLowerCase()}` : ''; T.busy = false; T.rounds++; T.S.net += w - put; T.S.hold = p.chips; const mine = w > put; T.say(top === 0 ? `You win ${money(K.pot)}${with_}` : `${who} wins${with_}`, mine ? 'good' : put > K.bb ? 'bad' : ''); if (mine) { T.G.audio.cash(w > K.bb * 20); T.G.daily('bet'); if (w - put >= 1000) T.G.daily('bigwin'); if (w - put > K.bb * 25) { T.rain(20); T.G.audio.win(); } } T.eye = Math.max(0, T.eye - 0.05); T.G.store();
    T.acts(p.chips >= K.bb ? [{ t: 'Cash out', sub: money(p.chips), cls: 'alt', fn: () => this.out() }, { t: 'Next hand', cls: 'go', fn: () => this.hand() }] : [{ t: 'Buy back in', sub: money(this.stake), cls: 'go', no: T.G.funds < this.stake, fn: () => { this.K = null; T.bet = this.stake; this.sit(); } }]);
  }
  out() { const T = this.T, n = this.K.seats[0].chips; T.back(n); T.S.hold = 0; T.G.audio.cash(true); this.K = null; T.say(n > this.stake ? `Up ${money(n - this.stake)}` : `${money(n)} back in your pocket`, n > this.stake ? 'good' : ''); this.idle(); }
  draw(all, end) {
    const K = this.K, show = end && K.shown; this.oE.replaceChildren(...K.seats.slice(1).map((p, i) => { const d = el('div', 'seat' + (p.out ? ' out' : '') + (!K.over && K.turn === i + 1 ? ' now' : '') + (end && K.win[i + 1] > 0 ? ' won' : '')), c = el('div', 'cards'); if (!p.out || end) for (const [q, k] of p.cards.map((x, j) => [x, j])) c.append(cardEl(!p.out && (show || this.peek === i + 1) ? q : null, all ? k : 0)); d.append(this.face(p.who), el('b', '', p.who.name), el('small', '', p.act || money(p.chips)), c); return d; }));
    const b = el('div', 'cards board5'); for (let i = 0; i < 5; i++) { const c = K.board[i]; if (c === undefined) b.append(el('i', 'card gap')); else { const q = cardEl(c); if (i >= (this.shownB || 0)) q.classList.add('new'); b.append(q); } } this.shownB = K.board.length; this.mE.replaceChildren(b, el('em', '', `Pot ${money(K.over ? K.win.reduce((x, y) => x + y, 0) : K.pot)}`)); const m = el('div', 'cards'); K.seats[0].cards.forEach((c, i) => { const q = cardEl(c, all ? i : 0); if (all) q.classList.add('new'); m.append(q); }); this.meE.className = 'me' + (K.seats[0].out ? ' out' : '') + (end && K.win[0] > 0 ? ' won' : ''); this.meE.replaceChildren(m, el('em', '', money(K.seats[0].chips)));
  }
  trick() { const K = this.K; return K && !K.over && !this.peek && K.live.length > 1 && K.turn === 0 && !this.T.busy ? 'Peek' : null; }
  cheat() { const K = this.K, L = K.seats.map((p, i) => [p, i]).filter(([p, i]) => i && !p.out).sort((a, b) => b[0].put - a[0].put); this.peek = L[0][1]; this.draw(); this.T.say(`${L[0][0].who.name} is holding ${R.handName(L[0][0].cards.concat(K.board)).toLowerCase()}`, 'good'); }
  risk() { return this.K.pot; }
  quit() { const T = this.T, K = this.K; if (!K) return; T.back(K.seats[0].chips); T.S.hold = 0; this.K = null; }
  forfeit() { this.T.back(this.K?.seats[0].chips || 0); this.T.S.hold = 0; this.K = null; }
  rules() { const L = el('ol'); for (const h of R.HANDS.slice().reverse()) L.append(el('li', '', h)); return [el('h3', '', 'Best five of seven cards wins'), el('p', '', 'Two cards are yours, five are for everybody. All three of them have a habit that gives them away.'), L]; }
}

/* ---------- gators ---------- */
class Race {
  constructor(T) { this.T = T; this.name = 'Gator racing'; this.list = el('div', 'gators'); this.c = canvas(720, 432); this.c.className = 'racec'; T.stage.append(this.list, this.c); this.dope = {}; this.fresh(); }
  fresh() { this.L = R.field(roll); this.dope = {}; this.pick = this.L.reduce((b, g, i, a) => (g.p > a[b].p ? i : b), 0); }
  idle() { const T = this.T; T.stage.classList.remove('spin'); this.show(); T.bets(true); T.acts([{ t: 'Race', cls: 'go', sub: `${money(T.bet)} on ${this.L[this.pick].name} pays ${money(T.bet * this.L[this.pick].odds)}`, fn: () => this.go() }]); }
  wager() { this.idle(); }
  show() { this.list.replaceChildren(...this.L.map((g, i) => { const b = el('button', (i === this.pick ? 'put' : '') + (this.dope[i] ? ' high' : '')); b.style.setProperty('--c', LANE[i]); b.append(el('i', '', i + 1), el('b', '', g.name), el('em', '', `×${g.odds}`)); b.onclick = () => { if (this.T.busy) return; this.pick = i; this.T.G.audio.ui(); this.idle(); }; return b; })); }
  go() { const T = this.T; if (T.busy || !T.stake(T.bet)) return; T.busy = true; this.order = this.next || R.race(this.L, roll, this.dope); this.next = null; T.bets(false); T.acts([{ t: 'Skip', cls: 'alt', fn: () => { T.speed = 4; } }]); T.say(''); T.stage.classList.add('spin'); this.t = 0; this.wob = this.L.map(() => [rnd() * 6, rnd.range(0.05, 0.13), rnd() * 6, rnd.range(0.02, 0.06)]); T.G.audio.horn(); T.talk('go', 1); }
  /** where gator i is, 0 to 1. The order is settled, how they get there is not */
  at(i, t) { const T = 5.6 + this.order.indexOf(i) * 0.24, u = clamp(t / T, 0, 1.04), [a, b, c, d] = this.wob[i], k = Math.max(0, 1 - u) * Math.min(1, u * 3); return u + k * (Math.sin(t * 1.3 + a) * b + Math.sin(t * 2.9 + c) * d); }
  tick(dt) { const T = this.T; if (this.t === undefined) return; const t0 = this.t; this.t += dt; this.paint(); if (Math.floor(t0 * 5) !== Math.floor(this.t * 5) && this.t < 5.6) T.G.audio.step(); if (this.t < 5.75 || this.ended) { if (this.ended && this.t > 7.6) { this.t = undefined; this.ended = false; this.fresh(); this.idle(); } return; } this.ended = true; const w = this.order[0], g = this.L[w], win = w === this.pick, pl = this.order.indexOf(this.pick) + 1; T.done(win ? T.bet * g.odds : 0, T.bet, win ? `${g.name} wins! ${money(T.bet * g.odds - T.bet)}` : `${g.name} wins. Yours came ${['', '', 'second', 'third', 'fourth', 'fifth', 'last'][pl]}`); }
  paint() {
    const g = this.c.getContext('2d'), W = 720, H = 432, h = H / 6, t = this.t; g.fillStyle = '#1d8a94'; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#1f929c' : '#1a7f89'; g.fillRect(0, i * h, W, h); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(((k * 131 + i * 57 - t * 90) % W + W) % W, i * h + 12 + (k % 3) * 20, 46, 3); } if (i) { for (let x = 0; x < W; x += 24) { g.fillStyle = (x / 24) % 2 ? '#e0432f' : '#f6eddb'; g.fillRect(x, i * h - 2, 24, 4); } } }
    for (let y = 0; y < H; y += 18) for (let x = 0; x < 2; x++) { g.fillStyle = (y / 18 + x) % 2 ? '#fff' : '#14100f'; g.fillRect(W - 74 + x * 12, y, 12, 18); } const lead = Math.max(...this.L.map((_, i) => this.at(i, t)));
    this.L.forEach((q, i) => { const p = this.at(i, t), x = 70 + p * (W - 150), y = i * h + h / 2, s = Math.sin(t * 13 + i); g.lineCap = 'round'; for (let k = 5; k > 0; k--) { g.beginPath(); g.moveTo(x - 24 - k * 12, y + 5 + Math.sin(t * 13 + i - k * 0.8) * k * 1.5); g.lineTo(x - 12 - k * 12, y + 5 + Math.sin(t * 13 + i - (k - 1) * 0.8) * (k - 1) * 1.5); g.lineWidth = 27 - k * 4; g.strokeStyle = '#4d7a30'; g.stroke(); } gatorHead(g, x + 12, y + 2 + s, 0.72); disc(g, x - 6, y - 15 + s, 14, '#14100f'); disc(g, x - 6, y - 15 + s, 12, LANE[i]); word(g, String(i + 1), x - 6, y - 14 + s, 17, '#14100f'); if (this.dope[i]) for (let k = 0; k < 3; k++) disc(g, x - 60 - k * 16, y + Math.sin(t * 9 + k) * 6, 5 - k, 'rgba(255,255,255,.6)'); if (i === this.pick) { g.beginPath(); g.moveTo(x + 56, y); g.lineTo(x + 70, y - 9); g.lineTo(x + 70, y + 9); g.fillStyle = '#f5bd2b'; g.fill(); } if (p === lead) this.lead = i; });
  }
  trick() { return !this.T.busy && !this.dope[this.pick] ? 'Dope it' : null; }
  cheat() { const T = this.T, bag = T.G.trade.bag, k = Object.keys(bag).filter((q) => bag[q] > 0 && DOPE[q]).sort((a, b) => bag[b] - bag[a])[0]; if (!k) { T.say('You need some product on you', 'bad'); T.G.audio.click(); return false; } bag[k]--; this.dope[this.pick] = 2.6; T.say(`${this.L[this.pick].name} just had some ${DOPE[k].name.toLowerCase()}`, 'good'); this.show(); }
  quit() { const T = this.T; if (this.t !== undefined && !this.ended) { const b = this.order[0] === this.pick ? T.bet * this.L[this.pick].odds : 0; T.back(b); T.S.net += b - T.bet; } }
  rules() { return [el('h3', '', 'Pick the one that is hungriest'), el('p', '', this.T.G.ui.w('Tap a gator, set your bet, race. Only first place pays.')), el('p', '', 'The number on the right is what your bet is multiplied by. Long shots pay more because they are bad at this.')]; }
}

/* ---------- the free wheel ---------- */
export const WAIT = 900;
class Wheel {
  constructor(T) { this.T = T; this.name = 'Free spin'; this.c = canvas(520); this.c.className = 'luckyc'; T.stage.append(this.c); this.a = rnd() * 6; this.paint(); }
  get left() { return Math.max(0, Math.ceil(this.T.S.free - this.T.G.save.stats.time)); }
  idle() { const T = this.T, w = this.left; T.bets(false); T.acts(w ? [{ t: `Again in ${w > 90 ? `${Math.ceil(w / 60)} minutes` : `${w} seconds`}`, no: true, fn() {} }] : [{ t: 'Spin', cls: 'go', sub: 'On the house', fn: () => this.spin() }]); }
  spin() { const T = this.T, S = TAU / R.PRIZES.length; if (T.busy || this.left) return; T.busy = true; T.S.free = T.G.save.stats.time + WAIT; this.i = this.next ?? R.luckyWheel(roll); this.next = null; this.from = this.a % TAU; const want = -TAU / 4 - (this.i + 0.5) * S + rnd.range(-0.36, 0.36) * S; this.to = want + TAU * 6 - (want < this.from ? 0 : TAU); this.t = 0; T.acts([]); T.G.audio.whoosh(); T.G.sim.room?.shop?.spin?.(9); }
  tick(dt) { if (this.t === undefined) return; this.t += dt; const u = clamp(this.t / 3.6, 0, 1), k = 1 - (1 - u) ** 3, S = TAU / R.PRIZES.length, was = Math.floor(this.a / S); this.a = this.from + (this.to - this.from) * k; if (Math.floor(this.a / S) !== was) this.T.G.audio.tick(); this.paint(); if (u >= 1) { this.t = undefined; this.give(); } }
  give() { const T = this.T, G = T.G, [name, k, n] = R.PRIZES[this.i]; T.busy = false; G.audio.loot(k === 'none' ? 0 : n > 900 || k === 'car' ? 4 : 2); T.say(k === 'none' ? 'Nothing. Story of my life' : `You win: ${name}`, k === 'none' ? 'bad' : 'good big'); if (k !== 'none') T.rain(18); T.G.score?.prize(k, n); T.top(); this.idle(); G.store(); }
  paint() { const g = this.c.getContext('2d'); g.clearRect(0, 0, 520, 520); turned(g, 'lucky', 520, 260, 266, this.a, drawLucky); g.save(); g.translate(260, 266); gatorHead(g, -3, 0, 0.8); g.restore(); g.beginPath(); g.moveTo(236, 2); g.lineTo(284, 2); g.lineTo(260, 52); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#14100f'; g.stroke(); }
  quit() { if (this.t !== undefined) { this.t = undefined; const [, k, n] = R.PRIZES[this.i]; this.T.G.score?.prize(k, n); } }
  rules() { return [el('h3', '', 'One spin on the house'), el('p', '', 'It costs nothing, every fifteen minutes. The sports car is real. So is the slice that says nothing.')]; }
}
/* wheels are painted once and then only turned: forty words a frame is a lot to ask of a phone */
const PIC = {};
function turned(g, id, size, x, y, a, draw) { const q = PIC[id] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = size; const k = c.getContext('2d'); k.translate(size / 2, size / 2); draw(k); return c; })(); g.save(); g.translate(x, y); g.rotate(a); g.drawImage(q, -size / 2, -size / 2); g.restore(); }
function drawRoulette(g) { const s = TAU / 37; disc(g, 0, 0, 208, '#4a2a1c'); disc(g, 0, 0, 200, '#c8983a'); disc(g, 0, 0, 194, '#3a2018'); for (let i = 0; i < 37; i++) { const n = R.WHEEL[i], a = i * s; g.beginPath(); g.moveTo(Math.cos(a) * 95, Math.sin(a) * 95); g.arc(0, 0, 172, a, a + s); g.lineTo(Math.cos(a + s) * 95, Math.sin(a + s) * 95); g.arc(0, 0, 95, a + s, a, true); g.fillStyle = n ? (R.RED.has(n) ? '#c8242a' : '#1c181a') : '#1f9a52'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#c8983a'; g.stroke(); g.save(); g.rotate(a + s / 2); g.translate(156, 0); g.rotate(TAU / 4); word(g, String(n), 0, 0, 21, '#fff'); g.restore(); } disc(g, 0, 0, 95, '#6a3a20'); disc(g, 0, 0, 84, '#8a5a2a'); g.fillStyle = '#e9b23a'; for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.fillRect(-6, 0, 12, 60); disc(g, 0, 60, 11, '#ffd968'); g.fillStyle = '#e9b23a'; } disc(g, 0, 0, 24, '#ffd968'); }
function drawLucky(g) { const n = R.PRIZES.length, S = TAU / n; disc(g, 0, 0, 250, '#4a2a1c'); disc(g, 0, 0, 243, '#e9b23a'); R.PRIZES.forEach(([t], i) => { const a = i * S; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 228, a, a + S); g.fillStyle = ['#d8303a', '#f2c23c', '#1f7a6c', '#f4efe4'][i % 4]; g.fill(); g.save(); g.rotate(a + S / 2); word(g, t, 148, 2, t.length > 8 ? 27 : 34, i % 4 === 1 || i % 4 === 3 ? '#14100f' : '#fff'); g.restore(); disc(g, Math.cos(a) * 236, Math.sin(a) * 236, 6, '#fff'); }); disc(g, 0, 0, 52, '#e9b23a'); disc(g, 0, 0, 44, '#1d4a3a'); }
const GAMES = { slots: Slots, blackjack: Blackjack, roulette: Roulette, dice: Dice, poker: Poker, race: Race, wheel: Wheel };
void symbol;
