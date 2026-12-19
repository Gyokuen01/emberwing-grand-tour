// Procedural terrain: coast, lake, patchwork fields, village plain and alpine ridge.
import { clamp, hash2, lerp } from "./config.js";

export const LAKE = { x: 1500, z: 1500, rx: 950, rz: 720 };
export const COAST_X = -1500;

function ridge(x, z) {
  const north = clamp((z - 2300) / 1500, 0, 1);
  const east = clamp((x - 2600) / 1500, 0, 1);
  const m = Math.max(north, east * 0.8);
  const peaks = 0.55 + 0.45 * Math.sin(x * 0.0016 + 1.7) * Math.cos(z * 0.0013 - 0.6);
  return m * m * 620 * peaks;
}
function rolling(x, z) {
  return 14 + 10 * Math.sin(x * 0.0011 + z * 0.0007) + 8 * Math.cos(z * 0.0014 - x * 0.0005);
}
export function groundHeight(x, z) {
  let h = rolling(x, z) + ridge(x, z);
  const lakeD = ((x - LAKE.x) / LAKE.rx) ** 2 + ((z - LAKE.z) / LAKE.rz) ** 2;
  if (lakeD < 1.35) h = lerp(-6, h, clamp((lakeD - 0.72) / 0.63, 0, 1));
  if (x < COAST_X) h = lerp(-8, h, clamp((x - COAST_X + 500) / 500, 0, 1));
  const airfieldD = Math.hypot(x, z);
  if (airfieldD < 950) h = lerp(6, h, clamp((airfieldD - 620) / 330, 0, 1));
  const villageD = Math.hypot(x - 720, z - 760);
  if (villageD < 620) h = lerp(12, h, clamp((villageD - 360) / 260, 0, 1));
  return h;
}
export function isWater(x, z) { return groundHeight(x, z) < 1.5; }

const FIELD_TONES = ["#7fae4c", "#93bd57", "#c9b458", "#6d9c46", "#a8c46a", "#d8c26a", "#5d8f43"];
export function terrainColor(x, z, h, dist) {
  let c;
  if (h < 1.5) c = dist > 1800 ? "#3d7ca8" : "#2f6f9e";
  else if (h < 5) c = "#e3d29b";
  else if (h > 430) c = "#f4f7fa";
  else if (h > 300) c = "#8d9299";
  else if (h > 170) c = "#5f7a52";
  else if (h > 90) c = "#4c7a3f";
  else {
    const cell = hash2(Math.floor(x / 360), Math.floor(z / 360));
    c = FIELD_TONES[Math.floor(cell * FIELD_TONES.length) % FIELD_TONES.length];
    if (Math.abs(((x % 360) + 360) % 360) < 7 || Math.abs(((z % 360) + 360) % 360) < 7) c = "#8a7a52";
  }
  return c;
}
export function fogMix(color, dist) {
  const t = clamp((dist - 1500) / 2600, 0, 0.78);
  if (t <= 0) return color;
  const n = parseInt(color.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const fr = 176, fg = 205, fb = 228;
  const mix = (a, f) => Math.round(lerp(a, f, t));
  return "rgb(" + mix(r, fr) + "," + mix(g, fg) + "," + mix(b, fb) + ")";
}
export function drawSky(ctx, w, h, horizonY, sunX, sunY, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, Math.max(1, horizonY + 160));
  grad.addColorStop(0, "#2e6db4");
  grad.addColorStop(0.45, "#6fa8d8");
  grad.addColorStop(0.8, "#cfe4f2");
  grad.addColorStop(1, "#f7e3b8");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 260);
  glow.addColorStop(0, "rgba(255,244,190,0.95)");
  glow.addColorStop(0.18, "rgba(255,226,140,0.55)");
  glow.addColorStop(1, "rgba(255,226,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  for (let i = 0; i < 26; i++) {
    const cx = ((hash2(i, 7) * (w + 500) + time * (4 + i % 5)) % (w + 500)) - 250;
    const cy = 36 + hash2(i, 13) * Math.max(60, horizonY - 90);
    const s = 0.55 + hash2(i, 21) * 1.15;
    drawCloud(ctx, cx, cy, s);
  }
}
function drawCloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 74 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 44 * s, y + 7 * s, 46 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 48 * s, y + 6 * s, 52 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 4 * s, y - 13 * s, 44 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}
