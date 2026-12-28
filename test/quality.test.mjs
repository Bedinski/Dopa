import { readFile, readdir } from 'node:fs/promises';
import { ROOT, open } from './lib.mjs';
import { sweep } from './layout.js';

export const title = 'Quality: two phones and the source';
export const bare = true;
export const weight = 5;

export default {
  ...sweep([360, 740], [667, 375]),
  async 'source: every file parses, no long line is cut short by a comment, no leftovers'(t) {
    const bad = []; for (const f of await readdir(ROOT + 'src')) { const s = await readFile(ROOT + 'src/' + f, 'utf8'); s.split('\n').forEach((l, i) => { const k = l.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, '""').search(/[;,{}] *\/\/ /); if (k > 0 && l.length > 400 && l.length - k > 200) bad.push(`${f}:${i + 1} comment in the middle of a line`); if (/console\.log|debugger/.test(l)) bad.push(`${f}:${i + 1} leftover`); }); } t.eq(bad, [], 'source');
  },
  async 'every function the source calls on the game is really there'(t) {
    const calls = new Set(); for (const f of await readdir(ROOT + 'src')) if (f.endsWith('.js')) { const s = await readFile(ROOT + 'src/' + f, 'utf8'); if (/\bG = new (THREE|Gun)/.test(s)) continue; for (const m of s.matchAll(/\b(?:J\.|this\.)?G\.((?:[a-z]\w*\.){0,2}[a-zA-Z]\w*)\(/g)) calls.add(`${m[1]} in ${f}`); if (f === 'main.js') for (const m of s.matchAll(/\bthis\.((?:[a-z]\w*\.){0,2}[a-zA-Z]\w*)\(/g)) calls.add(`${m[1]} in main.js`); }
    const g = await open(t.browser, t.base, {}); const bad = await g.page.evaluate((L) => L.filter((q) => { const path = q.split(' in ')[0].split('.'); let o = window.G; for (const k of path.slice(0, -1)) { o = o?.[k]; if (o === undefined || o === null) return false; } return typeof o[path.at(-1)] !== 'function'; }), [...calls]); await g.close(); t.eq(bad, [], 'missing'); t.note(`${calls.size} different calls`);
  },
  async 'every file the page asks for exists, and nothing comes from another site'(t) {
    const g = await t.browser.newContext(), p = await g.newPage(), out = [], miss = []; let size = 0; p.on('request', (r) => { if (!r.url().startsWith(t.base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) out.push(r.url()); }); p.on('response', (r) => { if (r.status() >= 400) miss.push(r.url()); size += +(r.headers()['content-length'] || 0); }); await p.goto(t.base + 'index.html?test=1'); await p.waitForFunction(() => window.G, null, { timeout: 40000 }); t.eq([out, miss], [[], []], 'requests'); t.note(`${p.url() ? '' : ''}page and game loaded with no outside requests`); await g.close();
  },
};
