// Posing people by hand, on top of whatever clip is playing. Directions are the body's own: x is their left, y is up towards the
// head, z is out of the chest, so the same pose works standing, lying down or rolling over.
import * as THREE from 'three';
import { clamp } from './util.js';

const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _m = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Matrix4(), _b = new THREE.Matrix4();
/** turn one bone so that it (or its child, if there is one) points along x, y, z */
export function aim(a, name, child, x, y, z, k) {
  const b = a.bones[name], c = child && a.bones[child]; b.parent.getWorldQuaternion(_q).invert(); _d.set(x, y, z).normalize(); if (a.rig.rotation.y) _d.applyQuaternion(a.rig.quaternion); _d.applyQuaternion(_m.copy(a.root.quaternion)).applyQuaternion(_q);
  if (c) _p.copy(c.position).normalize(); else _p.copy(UP); _r.setFromUnitVectors(_p, _d); b.quaternion.slerp(_r, k);
}
/** an arm: which side (1 left, -1 right), then where the upper and the lower half point. x counts outwards */
export const arm = (a, s, u, l, k) => { const S = s > 0 ? 'L' : 'R'; if (a.cut['arm' + S]) return; aim(a, 'UpperArm' + S, 'LowerArm' + S, s * u[0], u[1], u[2], k); aim(a, 'LowerArm' + S, 'Wrist' + S, s * l[0], l[1], l[2], k); };
/** a leg. Feet hang from the root of this rig, so the foot is carried along by hand. A missing one only has a thigh left */
export function leg(a, s, u, l, k) {
  const S = s > 0 ? 'L' : 'R'; aim(a, 'UpperLeg' + S, 'LowerLeg' + S, s * u[0], u[1], u[2], k); if (a.cut['leg' + S]) return; aim(a, 'LowerLeg' + S, null, s * l[0], l[1], l[2], k);
  const f = a.bones['Foot' + S], n = a.bones['LowerLeg' + S], K = a.mesh.skeleton, R = a.P.rel ||= {}; if (!R[S]) { const at = (b) => K.boneInverses[K.bones.indexOf(b)]; R[S] = new THREE.Matrix4().multiplyMatrices(at(n), _a.copy(at(f)).invert()); }
  n.updateWorldMatrix(true, false); f.parent.updateWorldMatrix(true, false); _b.copy(f.parent.matrixWorld).invert().multiply(_a.multiplyMatrices(n.matrixWorld, R[S])); _b.decompose(_p, _q, _s); f.position.lerp(_p, k); f.quaternion.slerp(_q, k);
}
export const head = (a, x, y, z, k) => { if (!a.cut.head) aim(a, 'Neck', 'Head', x, y, z, k); };
export const chest = (a, x, y, z, k) => aim(a, 'Torso', 'Chest', x, y, z, k);
const HIP = 0.88;
/** lay a body down round its hips: tipped forward (rx), sideways (rz), rolled over its long axis (spin), hips h metres off the ground */
export function lay(p, k, rx, rz, spin, h) {
  const a = p.actor, r = a.root; r.rotation.x = rx * k; r.rotation.z = rz * k; a.rig.rotation.y = spin * k; _d.set(0, HIP * r.scale.y, 0).applyQuaternion(r.quaternion); const up = clamp(k * 1.3, 0, 1);
  r.position.set(p.x - _d.x * up, p.y + (h - _d.y) * up, p.z - _d.z * up);
}
