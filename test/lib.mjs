// The test bench: a tiny static server, a real browser, and the handful of checks the tests use.
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
const FLAGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

export async function serve() {
  const srv = http.createServer(async (q, r) => {
    const path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (path === '/favicon.ico') { r.writeHead(204).end(); return; }
    try { const body = await readFile(join(ROOT, path === '/' ? 'index.html' : path)); r.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream', 'cache-control': 'max-age=600' }).end(body); } catch { r.writeHead(404).end(); }
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); return { url: `http://127.0.0.1:${srv.address().port}/`, close: () => srv.close() };
}

/** Playwright comes from node_modules or from wherever the machine keeps its global packages */
export function playwright() {
  const need = createRequire(import.meta.url); try { return need('playwright'); } catch { console.error('Playwright is missing. Run: npm install && npx playwright install chromium'); process.exit(2); }
}
export const launch = () => playwright().chromium.launch({ args: FLAGS });

class Fail extends Error {}
const show = (v) => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s && s.length > 260 ? s.slice(0, 260) + '...' : s; };

/** what a test gets: a phone with the game on it, and a few ways to complain */
export class Bench {
  constructor(page, suite, shots) { this.page = page; this.suite = suite; this.shots = shots; this.notes = []; }
  /** run a function inside the game. It gets T (test/page.js) and an optional plain value */
  game(fn, arg) { return this.page.evaluate(`(${fn})(window.T, ${JSON.stringify(arg ?? null)})`); }
  ok(v, what) { if (!v) throw new Fail(`${what} (got ${show(v)})`); }
  eq(a, b, what) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Fail(`${what}: expected ${show(b)}, got ${show(a)}`); }
  less(a, b, what) { if (!(a < b)) throw new Fail(`${what}: ${show(a)} should be under ${show(b)}`); }
  more(a, b, what) { if (!(a > b)) throw new Fail(`${what}: ${show(a)} should be over ${show(b)}`); }
  note(t) { this.notes.push(t); }
  async shot(name) { if (!this.shots) return; await mkdir(join(ROOT, 'test/out'), { recursive: true }); await this.page.evaluate(() => window.T?.draw()); await this.page.screenshot({ path: join(ROOT, 'test/out', `${this.suite}-${name}.png`) }); }
}

/** open the game on a phone of the given size, or on a computer with a mouse, stopped, ready to be stepped by hand */
export async function open(browser, base, { size = [390, 844], query = '', live = false, storage = null, bench = true, pc = false, dpr = 1 } = {}) {
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, ...(pc ? {} : { hasTouch: true, isMobile: true }), deviceScaleFactor: dpr }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(`${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' ').trim()}`)); page.on('console', (m) => { if (m.type() === 'error' && !/swiftshader|GPU stall|WebGL/i.test(m.text())) errors.push(`${m.text().slice(0, 300)} ${/404/.test(m.text()) ? m.location().url : ''}`.trim()); });
  if (storage) await page.addInitScript((s) => { if (!sessionStorage.primed) { sessionStorage.primed = 1; for (const k in s) localStorage.setItem(k, s[k]); } }, storage);
  await page.goto(`${base}index.html?test=1&dpr=1${query}`, { timeout: 60000 }); await page.waitForFunction(() => window.G, null, { timeout: 60000 }); if (bench) { if (!live) await page.evaluate(() => { G.loop = () => {}; }); await page.addScriptTag({ url: base + 'test/page.js', type: 'module' }); await page.waitForFunction(() => window.T); }
  return { page, ctx, errors, close: () => ctx.close() };
}
