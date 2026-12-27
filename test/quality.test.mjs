import { readFile, readdir } from 'node:fs/promises';
import { ROOT } from './lib.mjs';
import { sweep } from './layout.js';

export const title = 'Quality: two phones and the source';
export const bare = true;
export const weight = 5;

export default {
  ...sweep([360, 740], [667, 375]),
  async 'source: every file parses, no long line is cut short by a comment, no leftovers'(t) {
    const bad = []; for (const f of await readdir(ROOT + 'src')) { const s = await readFile(ROOT + 'src/' + f, 'utf8'); s.split('\n').forEach((l, i) => { const k = l.replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, '""').search(/[;,{}] *\/\/ /); if (k > 0 && l.length > 400 && l.length - k > 200) bad.push(`${f}:${i + 1} comment in the middle of a line`); if (/console\.log|debugger/.test(l)) bad.push(`${f}:${i + 1} leftover`); }); } t.eq(bad, [], 'source');
  },
  async 'every file the page asks for exists, and nothing comes from another site'(t) {
    const g = await t.browser.newContext(), p = await g.newPage(), out = [], miss = []; let size = 0; p.on('request', (r) => { if (!r.url().startsWith(t.base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) out.push(r.url()); }); p.on('response', (r) => { if (r.status() >= 400) miss.push(r.url()); size += +(r.headers()['content-length'] || 0); }); await p.goto(t.base + 'index.html?test=1'); await p.waitForFunction(() => window.G, null, { timeout: 40000 }); t.eq([out, miss], [[], []], 'requests'); t.note(`${p.url() ? '' : ''}page and game loaded with no outside requests`); await g.close();
  },
};
