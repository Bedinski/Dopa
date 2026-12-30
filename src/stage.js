// A small dark showroom with its own lights and camera. It shows one thing at a time and is only drawn while something moves.
import * as THREE from 'three';
import { U } from './gfx.js';
import { CarRenderer } from './cars.js';
import { gunGeo } from './guns3d.js';
import { Actor } from './people.js';
import { glow } from './textures.js';
import { clamp, damp } from './util.js';

const T = Math.tan(THREE.MathUtils.degToRad(15));
export class Stage {
  constructor(G) {
    this.G = G; this.exposure = 1.15; const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0x0c0d0f); this.cam = new THREE.PerspectiveCamera(30, 1, 0.05, 90); this.cars = new CarRenderer(s, true); this.yaw = 0.8; this.pitch = 0.25; this.zoom = 1; this.to = [0.8, 0.25, 1]; this.live = 0;
    const key = this.key = new THREE.DirectionalLight(0xfff0dc, 3.4); key.position.set(3, 6, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 4; const a = new THREE.DirectionalLight(0xe4ecf8, 2.4), b = new THREE.DirectionalLight(0xffdcb0, 2.2); a.position.set(-5, 2.2, -3); b.position.set(5, 1.6, -5); s.add(key, key.target, a, b, new THREE.HemisphereLight(0xc4c8d0, 0x26231f, 0.9));
    const add = (w, h, x, y, z, c, o, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glow(), color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.rotation.x = rx; return m; };
    const fg = new THREE.RingGeometry(0.01, 13, 40, 8).rotateX(-Math.PI / 2), fp = fg.attributes.position, fc = new Float32Array(fp.count * 4).fill(1); for (let i = 0; i < fp.count; i++) fc[i * 4 + 3] = clamp(1.25 - Math.hypot(fp.getX(i), fp.getZ(i)) / 9, 0, 1); fg.setAttribute('color', new THREE.BufferAttribute(fc, 4)); this.floor = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: 0x242426, roughness: 1, metalness: 0, vertexColors: true, transparent: true, depthWrite: false })); this.floor.renderOrder = -1; this.floor.receiveShadow = true; this.pool = add(17, 17, 0, 0.012, 0, 0x56524c, 0.85, -Math.PI / 2); this.back = new THREE.Group(); this.back.add(add(26, 13, -6, 3.4, -13, 0x8a7c68, 0.26), add(24, 12, 7, 2.6, -13, 0x62707e, 0.26)); this.pad = add(1, 1, 0, 0, 0, 0xa8a49a, 0.4); this.fill = new THREE.DirectionalLight(0xfff4e4, 0); s.add(this.floor, this.pool, this.back, this.pad, this.fill, this.fill.target);
  }
  /** what part of the screen the thing should fill: centre and half size, -1 to 1 */
  frame(cx, cy, rx, ry) { this.win = [cx, cy, rx, ry]; }
  look(yaw, pitch, zoom = 1) { this.to = [yaw, pitch, zoom]; this.live = 1.2; }
  /** put a car on the stage. Pass the same object again after changing it */
  car(c) { this.gunOff(); this.c = c; this.size = [c.model.L, (c.model.cab?.h || 2.4) + (c.look?.top || c.look?.wing > 1 ? 0.5 : 0.15)]; this.mid = this.size[1] * 0.42; this.floor.visible = this.pool.visible = true; this.pad.visible = false; this.fill.intensity = 0.7; const r = 5; Object.assign(this.key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 16 }); this.key.shadow.camera.updateProjectionMatrix(); this.live = 0.3; }
  gun(k, m) { this.gunOff(); this.c = null; const g = gunGeo(k, m); g.computeBoundingBox(); const B = g.boundingBox, c = new THREE.Vector3(); B.getCenter(c); g.translate(-c.x, -c.y, -c.z); g.scale(10, 10, 10); const e = this.g = this.cars.inst('gun', g, 1); delete this.cars.m.gun; e.mesh.count = 1; e.mesh.setMatrixAt(0, new THREE.Matrix4()); this.size = [B.max.z - B.min.z, B.max.y - B.min.y]; this.mid = 0; this.floor.visible = this.pool.visible = false; this.pad.visible = true; this.fill.intensity = 3.6; this.pad.scale.set(this.size[0] * 1.9, this.size[0] * 1.15, 1); const r = this.size[0] * 0.7; Object.assign(this.key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 16 }); this.key.shadow.camera.updateProjectionMatrix(); this.live = 0.3; }
  /** somebody in an outfit, standing still like a man at the tailor's */
  person(outfit, look) { const P = this.G.people; this.gunOff(); this.c = null; const A = this.actor ||= new Actor(P, outfit, look, 1.22); A.dress(outfit, look); if (!A.root.parent) { this.scene.add(A.root); A.play('idle'); A.move.update(0.4); } A.root.visible = true; this.size = [1.25, 2.32]; this.mid = 1.12; this.floor.visible = this.pool.visible = true; this.pad.visible = false; this.fill.intensity = 1.3; const r = 2; Object.assign(this.key.shadow.camera, { left: -r, right: r, top: r + 1, bottom: -r, near: 0.5, far: 16 }); this.key.shadow.camera.updateProjectionMatrix(); this.live = 0.4; }
  gunOff() { if (this.actor) this.actor.root.visible = false; if (this.g) { this.g.mesh.removeFromParent(); this.g.mesh.geometry.dispose(); this.g = null; } }
  drag(dx, dy) { this.to[0] -= dx * 0.011; this.to[1] = clamp(this.to[1] + dy * 0.006, 0.02, 1.1); this.live = 0.6; }
  /** true while there is something new to see */
  get busy() { return this.live > 0; }
  update(dt) {
    this.live -= dt; const [y, p, z] = this.to, k = 7; if (Math.abs(y - this.yaw) + Math.abs(p - this.pitch) + Math.abs(z - this.zoom) > 0.004) this.live = Math.max(this.live, 0.05); this.yaw = damp(this.yaw, y, k, dt); this.pitch = damp(this.pitch, p, k, dt); this.zoom = damp(this.zoom, z, k, dt);
    const [cx, cy, rx, ry] = this.win || [0, 0.3, 0.95, 0.5], asp = innerWidth / innerHeight, [L, H] = this.size, side = Math.abs(Math.sin(this.yaw)), face = Math.abs(Math.cos(this.yaw)), wide = L * side + (this.c ? this.c.model.W + 0.3 : L * 0.12) * face, D = Math.max(wide / 2 * 1.12 / (T * asp * rx), (H + (L * face + (this.c ? this.c.model.W * side : 0)) * Math.sin(Math.max(0, this.pitch))) / 2 * 1.02 / (T * ry)) * this.zoom + (L * face + (this.c ? this.c.model.W * side : 0)) * 0.42, cam = this.cam, q = Math.cos(this.pitch) * D;
    cam.position.set(Math.sin(this.yaw) * q, this.mid + Math.sin(this.pitch) * D, Math.cos(this.yaw) * q); if (this.c) cam.position.y = Math.max(0.15, cam.position.y); cam.up.set(0, 1, 0); cam.lookAt(0, this.mid, 0); cam.aspect = asp; cam.updateProjectionMatrix(); const e = cam.projectionMatrix.elements; e[8] = -cx; e[9] = -cy; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(); this.back.rotation.y = this.yaw; this.fill.position.set(Math.sin(this.yaw - 0.5) * 5, this.mid + 2.6, Math.cos(this.yaw - 0.5) * 5); this.pad.quaternion.copy(cam.quaternion); this.pad.position.set(-cam.position.x, 2 * this.mid - cam.position.y, -cam.position.z).multiplyScalar(this.size[0] * 0.6 / D);
    this.cars.sync(this.c ? [this.c] : [], cam, 0.12, this.t = (this.t || 0) + dt);
  }
  draw() { const g = this.G.gfx, n = U.uNight.value, w = U.uWet.value, c = U.uCut.value; U.uNight.value = 0.5; U.uWet.value = U.uCut.value = U.uWin.value.w = 0; this.scene.environment = g.scene.environment; this.scene.environmentIntensity = 0.75; g.set = this; g.damage = g.slow = 0; g.render(); g.set = null; U.uNight.value = n; U.uWet.value = w; U.uCut.value = c; }
}
