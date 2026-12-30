// Posing people by hand, on top of whatever take is playing. Directions are the body's own: x is their left, y is up towards the
// head, z is out of the chest, so the same pose works standing, lying down or rolling over.
import * as THREE from 'three';
import { clamp } from './util.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, _p = new V3(), _d = new V3(), _e = new V3(), _h = new V3(), _z = new V3(), _q = new Q4(), _r = new Q4(), _m = new Q4(), _w = new Q4(), UP = new V3(0, 1, 0), FLAT = new Q4(), _a = new THREE.Matrix4(), LIMB = {};
/** how a limb lies in the pose everything is counted from: along which way it points, around what it bends, and how to undo that */
function limb(name) {
  if (LIMB[name]) return LIMB[name]; const s = name.endsWith('L') ? 1 : -1, leg = name.includes('Leg'), d = leg ? new V3(0, -1, 0) : new V3(s, 0, 0), h = leg ? new V3(1, 0, 0) : new V3(0, -s, 0); return (LIMB[name] = { d, h, f: new Q4().setFromRotationMatrix(_a.makeBasis(h, d, _z.crossVectors(h, d))).invert() });
}
/** the way the body as a whole is turned */
const whole = (a) => { _w.copy(a.root.quaternion); if (a.rig.rotation.y) _w.multiply(a.rig.quaternion); return _w; };
/** turn one bone so that it (or its child, if there is one) points along x, y, z */
export function aim(a, name, child, x, y, z, k) {
  const b = a.bones[name], c = child && a.bones[child]; b.parent.getWorldQuaternion(_q).invert(); _d.set(x, y, z).normalize().applyQuaternion(whole(a)).applyQuaternion(_q);
  if (c) _p.copy(c.position).normalize(); else _p.copy(UP); _r.setFromUnitVectors(_p, _d); b.quaternion.slerp(_r, k);
}
/** one half of a limb: along d, bending around h. Both as the body sees them */
function half(a, name, d, h, k) { const b = a.bones[name], L = limb(name); _z.crossVectors(h, d); _r.setFromRotationMatrix(_a.makeBasis(h, d, _z)).multiply(L.f).premultiply(whole(a)); b.parent.getWorldQuaternion(_q).invert(); _r.premultiply(_q); b.quaternion.slerp(_r, k); }
/** the axis an elbow or a knee has to turn around so that the two halves point along _d and _e. A straight limb takes the one it would have anyway */
function hinge(name) { const L = limb(name); _m.setFromUnitVectors(L.d, _d); _p.copy(L.h).applyQuaternion(_m); _h.crossVectors(_d, _e).addScaledVector(_p, 0.12); if (_h.lengthSq() < 1e-4) _h.copy(_p); return _h; }
const square = (h, d) => h.addScaledVector(d, -h.dot(d)).normalize(), _g = new V3();
/** an arm: which side (1 left, -1 right), then where the upper and the lower half point. x counts outwards */
export function arm(a, s, u, l, k) {
  const S = s > 0 ? 'L' : 'R'; if (a.cut['arm' + S]) return; _d.set(s * u[0], u[1], u[2]).normalize(); _e.set(s * l[0], l[1], l[2]).normalize(); hinge('UpperArm' + S); _g.copy(_h); half(a, 'UpperArm' + S, _d, square(_h, _d), k); half(a, 'LowerArm' + S, _e, square(_g, _e), k); a.bones['Wrist' + S].quaternion.slerp(FLAT, k);
}
/** a leg. A missing one only has a thigh left */
export function leg(a, s, u, l, k) {
  const S = s > 0 ? 'L' : 'R'; _d.set(s * u[0], u[1], u[2]).normalize(); _e.set(s * l[0], l[1], l[2]).normalize(); hinge('UpperLeg' + S); _g.copy(_h); half(a, 'UpperLeg' + S, _d, square(_h, _d), k); if (a.cut['leg' + S]) return; half(a, 'LowerLeg' + S, _e, square(_g, _e), k); a.bones['Foot' + S].quaternion.slerp(FLAT, k);
}
export const head = (a, x, y, z, k) => { if (!a.cut.head) aim(a, 'Neck', 'Head', x, y, z, k); };
export const chest = (a, x, y, z, k) => aim(a, 'Torso', 'Chest', x, y, z, k);
/** lay a body down round its hips: tipped forward (rx), sideways (rz), rolled over its long axis (spin), hips h metres off the ground */
export function lay(p, k, rx, rz, spin, h) {
  const a = p.actor, r = a.root; r.rotation.x = rx * k; r.rotation.z = rz * k; a.rig.rotation.y = spin * k; _d.set(0, a.move.R.hip * r.scale.y * a.rig.scale.y, 0).applyQuaternion(r.quaternion); const up = clamp(k * 1.3, 0, 1);
  r.position.set(p.x - _d.x * up, p.y + (h - _d.y) * up, p.z - _d.z * up);
}
