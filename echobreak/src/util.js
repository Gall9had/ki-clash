import * as THREE from 'three';
export const V3 = THREE.Vector3, Q4 = THREE.Quaternion, UP = new V3(0, 1, 0);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)), pick = a => a[Math.random() * a.length | 0];
export const damp = (k, dt) => 1 - Math.exp(-k * dt), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const hexCss = n => '#' + n.toString(16).padStart(6, '0'), $ = id => document.getElementById(id);
export const angLerp = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
