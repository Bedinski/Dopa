#!/usr/bin/env node
// node test/run.mjs [names...] [--only words] [--shots] [--jobs N] [--list]
// Every *.test.mjs file is one phone. Files run side by side; the ones marked `alone` measure speed, so they run last, by themselves.
import { readdir } from 'node:fs/promises';
import os from 'node:os';
import { Bench, ROOT, launch, open, serve } from './lib.mjs';

const args = process.argv.slice(2), flag = (k) => args.includes('--' + k), at = args.indexOf('--jobs'), JOBS = at >= 0 ? +args[at + 1] : Math.min(4, Math.max(1, os.cpus().length)), only = args.indexOf('--only'), some = only >= 0 ? args[only + 1] : '', want = args.filter((a, i) => !a.startsWith('--') && !(at >= 0 && i === at + 1) && !(only >= 0 && i === only + 1));
const files = (await readdir(ROOT + 'test')).filter((f) => f.endsWith('.test.mjs')).filter((f) => !want.length || want.some((w) => f.includes(w)));
const suites = await Promise.all(files.map(async (f) => ({ file: f, id: f.replace('.test.mjs', ''), ...(await import('./' + f)) }))); if (flag('list')) { for (const q of suites) console.log(q.id.padEnd(12), Object.keys(q.default).join(' | ')); process.exit(0); }
const srv = await serve(), t0 = Date.now(), bad = []; let passed = 0;

async function play(browser, Q) {
  const lines = [], t1 = Date.now(), tests = Object.entries(Q.default).filter(([n]) => n.includes(some)); if (!tests.length) return; let game = null; const boot = async () => { game = Q.bare ? { errors: [], close() {} } : await open(browser, srv.url, Q.phone || {}); };
  try { await boot(); } catch (e) { bad.push(Q.id); console.log(`\n${Q.id}\n  ✗ did not start: ${e.message.split('\n')[0]}`); return; }
  for (const [name, fn] of tests) {
    const b = new Bench(game.page, Q.id, flag('shots')); Object.assign(b, { browser, base: srv.url }); let why = null, timer; const t2 = Date.now(); game.errors.length = 0;
    try { await Promise.race([fn(b), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`still going after ${Q.limit || 60} seconds`)), (Q.limit || 60) * 1000); })]); if (game.errors.length) why = 'error in the game: ' + game.errors[0]; } catch (e) { why = e.message.split('\n').slice(0, 2).join(' ').replace('page.evaluate: ', ''); if (game.errors.length) why += ' / ' + game.errors[0]; } clearTimeout(timer);
    const secs = ((Date.now() - t2) / 1000).toFixed(1); if (why) { bad.push(`${Q.id}: ${name}`); lines.push(`  ✗ ${name} (${secs}s)\n      ${why}`); } else { passed++; lines.push(`  ✓ ${name} (${secs}s)`); } for (const n of b.notes) lines.push('      ' + n); if (/still going/.test(why)) { await game.close(); await boot(); }
  }
  await game.close(); console.log(`\n${Q.title || Q.id} (${((Date.now() - t1) / 1000).toFixed(0)}s)\n${lines.join('\n')}`);
}
async function pool(list, n) { const q = list.slice().sort((a, b) => (b.weight || 1) - (a.weight || 1)); await Promise.all(Array.from({ length: Math.min(n, q.length) }, async () => { const b = await launch(); while (q.length) await play(b, q.shift()); await b.close(); })); }
await pool(suites.filter((q) => !q.alone), JOBS); await pool(suites.filter((q) => q.alone), 1); srv.close();
console.log(`\n${passed} passed, ${bad.length} failed, ${((Date.now() - t0) / 1000).toFixed(0)} seconds${bad.length ? '\n' + bad.map((b) => '  ✗ ' + b).join('\n') : ''}`); process.exit(bad.length ? 1 : 0);
