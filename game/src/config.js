// Emberwing Grand Tour — shared constants for the whole game.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FOCAL = 760;
export const GRAVITY = 9.81;
export const SEA_LEVEL = 0;
export const RUNWAY = { x: 0, zMin: -620, zMax: 620, halfWidth: 34, headingDeg: 360 };
export const PLANE_NAME = "Emberwing EW-9";
export const AIRFIELD_NAME = "Ember Bay Airfield";
export const RING_RADIUS = 58;
export const COURSE_PAR_SECONDS = 210;
export const DIFFICULTIES = [
  { id: "calm", label: "Calm morning", wind: 1.5, gust: 0.4, scoreMul: 1 },
  { id: "breeze", label: "Lake breeze", wind: 5.5, gust: 1.6, scoreMul: 1.35 },
  { id: "gale", label: "Ridge gale", wind: 10, gust: 3.4, scoreMul: 1.8 },
];
export const PALETTE = {
  ink: "#10233c", paper: "#f6ecd7", gold: "#ffb52e", goldHot: "#ffe08a",
  panel: "#16283f", panelEdge: "#3d5a7d", gaugeFace: "#0d1a2b",
  good: "#57e389", warn: "#ffcf4d", bad: "#ff6b5e", cyan: "#7fe7ff",
};
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
export function headingDeg(rad) {
  const d = (rad * 180 / Math.PI) % 360;
  return (d + 360) % 360;
}
export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
export function hash2(x, z) {
  let n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
