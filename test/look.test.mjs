export const title = 'The look: rooms, clothes, things on the ground';
export const weight = 2;

export default {
  async 'every room is made of real materials, lit by its own lamps, and cheap to draw'(t) {
    const r = await t.game(async (T) => {
      const { KIND } = await import('/src/indoor.js'), names = Object.keys(KIND), G = T.G, o = {}, look = (id) => { const R = G.sim.room; T.draw(); const kinds = new Set(); let tri = 0, lit = false; R.group.traverse((m) => { if (!m.isMesh || !m.visible) return; const g = m.geometry; lit ||= !!m.userData.floor; tri += (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.count ?? 1); const a = g.attributes.aKin; if (a) for (let i = 0; i < a.count; i += 3) kinds.add(names[Math.floor(a.getX(i) + 0.001)]); }); o[id] = { kinds: kinds.size, tri: Math.round(tri), lit }; };
      for (const id of ['loft', 'ammo', 'noodle', 'club', 'deli', 'pawn', 'pharm', 'jewel', 'casino', 'threads', 'motors']) { await T.fresh({ save: { story: 8 }, nocops: true, crowd: false }); G.goIn(id); await T.run(0.3); look(id); }
      for (const id of ['arcade', 'diner', 'laundry', 'gym', 'cabs', 'cargo']) for (const l of [1, 3]) { await T.fresh({ save: { story: 8 }, nocops: true, crowd: false }); G.halls.biz.id = id; G.save.fronts[id] = l; G.goIn('biz'); await T.run(0.3); look(id + l); }
      return o;
    });
    for (const id in r) { t.more(r[id].kinds, 3, `${id}: kinds of material`); t.ok(r[id].lit, `${id}: lamps and shadows on the floor`); t.less(r[id].tri, 160000, `${id}: triangles`); }
    t.note(Object.entries(r).map(([k, v]) => `${k} ${Math.round(v.tri / 1000)}k`).join(', '));
  },
  async 'nobody wears the color of their own skin'(t) {
    const r = await t.game(async (T) => {
      const { Actor, LOOKS, randomLook, PED_OUTFITS } = await import('/src/people.js'), WHO = (await import('/assets/people/index.js')).default, A = new Actor(T.G.people, 'tee', randomLook()), bad = []; let n = 0; const s = (c) => c.map((q) => Math.max(0, q) ** (1 / 2.2));
      for (let i = 0; i < 400; i++) { const o = PED_OUTFITS[i % PED_OUTFITS.length]; A.dress(o, randomLook({ raw: false })); const k = s(WHO[A.outfit.split('|')[2]].hand.map((c, q) => c * A.u.uTone.value.getComponent(q))); for (const q of ['uTop', 'uLeg']) { const v = A.u[q].value; if (!v.w) continue; n++; const c = s([v.x, v.y, v.z]), d = Math.hypot(c[0] - k[0], c[1] - k[1], c[2] - k[2]); if (d < 0.1) bad.push([A.outfit, q, d.toFixed(2)]); } } A.dress('hero', LOOKS.hero); return { n, bad: bad.length, some: bad.slice(0, 4), hero: A.outfit };
    });
    t.more(r.n, 300, 'pieces of clothing'); t.less(r.bad / r.n, 0.04, `too close to skin: ${JSON.stringify(r.some)}`); t.eq(r.hero, 'hero|m10|m17|', 'you wear what is yours'); t.note(`${r.n} pieces of clothing, ${r.bad} close to skin`);
  },
  async 'what people drop lies on the ground where it fell, and is simple enough to have plenty of'(t) {
    const r = await t.game(async (T) => {
      const s = T.s, o = {}; await T.fresh({ nocops: true, crowd: false, traffic: false, god: true, x: 60, z: -33 }); const L = [...['cash', 'health', 'armor', 'ammo', 'bribe', 'tape', 'nade', 'fire', 'parcel'].map((k) => [k]), ...['moss', 'eye', 'snow', 'jelly', 'knock', 'toad', 'last'].map((k) => ['dope', 1, k]), ...[0, 1, 2, 3, 4].map((q) => ['item', { r: q }])];
      const D = L.map(([k, n = 1, w], i) => s.drop(k, 70 + (i % 7) * 1.5, -34 + (i / 7 | 0) * 2, n, w)); await T.run(1); const A = D.map((d) => [d.m.position.y, d.m.rotation.y]); await T.run(1); D.forEach((d, i) => { const g = d.m.geometry; g.computeBoundingBox(); o[L[i][0] + (L[i][2] || L[i][1]?.r || '')] = { still: d.m.position.y === A[i][0] && d.m.rotation.y === A[i][1], low: +(g.boundingBox.min.y).toFixed(3), wide: +(g.boundingBox.max.x - g.boundingBox.min.x).toFixed(2), tri: g.attributes.position.count / 3 }; }); return o;
    });
    for (const k in r) { const q = r[k]; t.ok(q.still, `${k}: lies still`); t.more(q.low, -0.02, `${k}: not in the ground`); t.less(q.low, 0.03, `${k}: not in the air`); t.less(q.tri, 2600, `${k}: triangles`); }
  },
  async 'behind a cart you are a shape with a lit edge, under a tree you keep your colors'(t) {
    const r = await t.game(async (T) => {
      const City = await import('/src/city.js'), s = T.s, o = {}; await T.fresh({ nocops: true, crowd: false, traffic: false, god: true }); const free = (x, z) => !s.hitStatic(x, z, 0.5), leaf = (x, z) => !!s.under(x, z), put = async (x, z) => { for (const p of s.peds.slice()) if (!p.isPlayer) s.removePed(p); T.P.x = x; T.P.z = z; const p = s.addPed({ x: x - 0.9, z: z + 0.5, state: 'idle', t: 99 }); await T.run(1); return [T.P, p].map((q) => [q.actor.ghost.visible, q.actor.solid.value]); };
      const k = City.PROPS.stand.list.find((q) => free(q.x - 1.4, q.z - 1.4) && !leaf(q.x - 1.4, q.z - 1.4) && !leaf(q.x - 2.3, q.z - 0.9)); o.cart = await put(k.x - 1.4, k.z - 1.4); const w = City.trees.round.find((q) => City.kindAt(q.x, q.z) === 'K' && free(q.x - 1.7, q.z - 1.7) && leaf(q.x - 1.7, q.z - 1.7) && leaf(q.x - 2.6, q.z - 1.2)); o.tree = await put(w.x - 1.7, w.z - 1.7); return o;
    });
    t.eq(r.cart, [[true, 1], [true, 1]], 'you and a stranger behind a cart'); t.eq(r.tree, [[true, 0], [true, 0]], 'you and a stranger under a tree');
  },
  async 'nobody walks on water, and nothing hidden lies where you cannot go'(t) {
    const r = await t.game(async (T) => {
      const City = await import('/src/city.js'), s = T.s, G = T.G, o = { wet: [], lost: [] }; await T.fresh({ nocops: true, crowd: false, traffic: false, god: true, save: { tapes: [] } }); for (const q of s.pickups.slice()) q.keep && ['tape', 'bribe'].includes(q.kind) && s.hitStatic(q.x, q.z, 0.36, 0.16) && o.lost.push([q.kind, q.x, q.z]); o.n = s.pickups.filter((q) => q.kind === 'tape').length;
      const X = City.cellC(0) + 9, Z = City.cellC(3) - 10; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; let x = X + Math.cos(a) * 9.2, z = Z + Math.sin(a) * 8; const p = { x, z, y: 0.16, r: 0.36, vx: -Math.cos(a) * 4, vz: -Math.sin(a) * 4 }; for (let q = 0; q < 180; q++) s.moveFoot(p, 1 / 60); if (Math.hypot((p.x - X) / 6.4, (p.z - Z) / 5) < 1) o.wet.push([i, +(p.x - X).toFixed(1), +(p.z - Z).toFixed(1)]); }
      G.snap(); return o;
    });
    t.eq(r.wet, [], 'the pond keeps you out from every side'); t.eq(r.n, 12, 'twelve tapes'); t.eq(r.lost, [], 'all of them can be picked up');
  },
};
