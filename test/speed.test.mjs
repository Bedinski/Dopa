export const title = 'Speed: thinking time, drawing work, memory';
export const alone = true;

/** a fixed walk, drive or chase with the graphics chip taken out of the sum: what is left is our own code */
const lap = (t, mode) => t.game(async (T, mode) => {
  const G = T.G, s = T.s, P = T.P, room = mode === 'jewel' || mode === 'casino'; await T.fresh({ save: { story: 4 }, crowd: true, traffic: true, god: true, x: -10, z: -12, seed: 7, guns: { smg: 900 }, w: 'smg', nocops: mode !== 'cops' }); if (mode === 'car') { const k = s.addCar('muscle', -30, -30, 0, { role: 'left' }); P.x = -28; P.z = -30; s.enterCar(k); } if (mode === 'cops') s.setHeat(60); if (room) { const p = G.places.find((q) => q.id === mode); P.x = p.x; P.z = p.z + 1; await T.run(0.2); T.use(); await T.real(() => s.room && !G.busy, 6000); }
  const gl = G.gfx.renderer.getContext(), st = { c: 0, v: 0, g: 0, r: 0 }, keep = {}, f = (n, k, q) => { keep[n] = gl[n]; gl[n] = (...a) => { st.c++; st.v += a[k] * (q ? a[q] : 1); }; }; f('drawArrays', 2); f('drawElements', 1); f('drawArraysInstanced', 2, 3); f('drawElementsInstanced', 1, 4); const R = G.gfx.render; G.gfx.render = function () { const q = performance.now(); R.call(G.gfx); st.r += performance.now() - q; };
  const go = (n) => { for (let i = 0; i < n; i++) { G.input.id = 1; G.input.sx = Math.sin(i * 0.01); G.input.sy = Math.cos(i * 0.01); const q = performance.now(); G.frame(1 / 60); st.g += performance.now() - q; if (i % 50 === 49) window.T.cool?.(); } }; go(150); const runs = []; for (let k = 0; k < 4; k++) { Object.assign(st, { c: 0, v: 0, g: 0, r: 0 }); go(120); runs.push({ game: (st.g - st.r) / 120, draw: st.r / 120, calls: st.c / 120, tri: st.v / 360000 }); } G.input.id = null; G.input.sx = G.input.sy = 0; G.gfx.render = R; delete G.gfx.render; for (const n in keep) delete gl[n];
  const best = (k) => +Math.min(...runs.map((r) => r[k])).toFixed(2); return { game: best('game'), draw: best('draw'), calls: Math.round(best('calls')), kTri: Math.round(best('tri')), people: s.peds.length, cars: s.cars.length };
}, mode);

export default {
  async 'walking, driving, a five-star chase, a shop and a full casino stay inside the budget'(t) {
    // a 2021 mid-range phone runs this code about four times slower than a desktop core: 16 ms a frame leaves us 4
    const MAX = { foot: [3, 3, 240, 620], car: [3, 3.5, 260, 700], cops: [4, 3.5, 300, 760], jewel: [2, 2, 160, 400], casino: [3, 2.5, 220, 560] }; for (const m in MAX) { const r = await lap(t, m); t.note(`${m.padEnd(5)} ${r.game} ms thinking, ${r.draw} ms drawing, ${r.calls} draw calls, ${r.kTri}k triangles, ${r.people} people, ${r.cars} cars`); t.less(r.game, MAX[m][0], `${m}: thinking`); t.less(r.draw, MAX[m][1], `${m}: drawing`); t.less(r.calls, MAX[m][2], `${m}: draw calls`); t.less(r.kTri, MAX[m][3], `${m}: thousand triangles`); }
  },
  async 'an hour of play does not pile things up'(t) {
    const r = await t.game(async (T) => { const G = T.G, s = T.s, I = G.gfx.renderer.info, count = () => { let n = 0; G.gfx.scene.traverse(() => n++); return [n, I.memory.geometries, I.memory.textures, document.querySelectorAll('*').length]; }, lap = async () => { await T.fresh({ save: { story: 4 }, crowd: true, traffic: true, god: true, guns: { smg: 900 }, w: 'smg' }); s.setHeat(40); for (let i = 0; i < 10; i++) { T.P.x = -210 + 60 * (i % 7); T.P.z = -210 + 60 * (i * 3 % 7); T.G.snap(); for (const p of s.peds.slice(0, 5)) s.killPed(p, T.P); s.blast(T.P.x + 6, T.P.z, 5, 90); await T.run(2.5, 1 / 30); } T.draw(); }; await lap(); await lap(); const a = count(); for (let i = 0; i < 4; i++) await lap(); return [a, count()]; }); const names = ['objects', 'geometries', 'textures', 'page elements']; names.forEach((n, i) => t.less(r[1][i], r[0][i] * 1.12 + 6, `${n} stay level`)); t.note(names.map((n, i) => `${n} ${r[0][i]} to ${r[1][i]}`).join(', '));
  },
};
