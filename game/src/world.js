// World rendering: perspective projection, terrain mesh, runway, village, rings.
import { FOCAL, RUNWAY, RING_RADIUS, VIEW_H, VIEW_W, clamp, hash2 } from "./config.js";
import { fogMix, groundHeight, terrainColor } from "./terrain.js";

export const RING_COURSE = [
  { x: 0, y: 190, z: 1550, name: "Departure Gate" },
  { x: 720, y: 250, z: 2150, name: "Village Climb" },
  { x: 1520, y: 310, z: 2350, name: "Lake North" },
  { x: 2350, y: 390, z: 1650, name: "Ridge Shoulder" },
  { x: 2650, y: 470, z: 520, name: "Alpine Window" },
  { x: 2150, y: 430, z: -620, name: "East Descent" },
  { x: 1120, y: 330, z: -1250, name: "Orchard Turn" },
  { x: 0, y: 270, z: -1750, name: "South Marker" },
  { x: -1120, y: 310, z: -1120, name: "Coast Sweep" },
  { x: -1520, y: 270, z: 60, name: "Lighthouse Gate" },
  { x: -920, y: 230, z: 1120, name: "Harbour Return" },
  { x: -260, y: 180, z: 980, name: "Finals Gate" },
];

export function makeCamera(plane) {
  const fx = Math.sin(plane.heading), fz = Math.cos(plane.heading);
  return {
    x: plane.x - fx * 26, y: plane.y + 9, z: plane.z - fz * 26,
    heading: plane.heading, pitch: plane.pitch,
    horizonY: VIEW_H * 0.44 + plane.pitch * FOCAL * 0.82,
  };
}
export function project(cam, x, y, z) {
  const dx = x - cam.x, dz = z - cam.z;
  const s = Math.sin(cam.heading), c = Math.cos(cam.heading);
  const forward = dx * s + dz * c;
  const right = dx * c - dz * s;
  if (forward < 9) return null;
  return {
    x: VIEW_W / 2 + (right / forward) * FOCAL,
    y: cam.horizonY - ((y - cam.y) / forward) * FOCAL,
    forward, scale: FOCAL / forward,
  };
}
function poly(ctx, pts, fill) {
  if (pts.some((p) => !p)) return;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fill();
}
export function drawTerrainMesh(ctx, cam, plane) {
  const step = 150, extent = 3300;
  const cx = Math.round(plane.x / step) * step;
  const cz = Math.round(plane.z / step) * step;
  const quads = [];
  for (let gx = cx - extent; gx < cx + extent; gx += step) {
    for (let gz = cz - extent; gz < cz + extent; gz += step) {
      const mx = gx + step / 2, mz = gz + step / 2;
      const dist = Math.hypot(mx - cam.x, mz - cam.z);
      if (dist > extent + step) continue;
      quads.push({ gx, gz, dist });
    }
  }
  quads.sort((a, b) => b.dist - a.dist);
  for (const q of quads) {
    const corners = [
      [q.gx, q.gz], [q.gx + step, q.gz], [q.gx + step, q.gz + step], [q.gx, q.gz + step],
    ].map(([x, z]) => project(cam, x, Math.max(0, groundHeight(x, z)), z));
    if (corners.some((p) => !p)) continue;
    if (corners.every((p) => p.x < -80 || p.x > VIEW_W + 80 || p.y < -80 || p.y > VIEW_H + 120)) continue;
    const h = groundHeight(q.gx + step / 2, q.gz + step / 2);
    poly(ctx, corners, fogMix(terrainColor(q.gx + step / 2, q.gz + step / 2, h, q.dist), q.dist));
  }
}
export function drawRunway(ctx, cam, time) {
  const y = 6.4;
  const seg = 16;
  for (let i = 0; i < seg; i++) {
    const z0 = RUNWAY.zMin + (i / seg) * (RUNWAY.zMax - RUNWAY.zMin);
    const z1 = RUNWAY.zMin + ((i + 1) / seg) * (RUNWAY.zMax - RUNWAY.zMin);
    poly(ctx, [
      project(cam, -RUNWAY.halfWidth, y, z0), project(cam, RUNWAY.halfWidth, y, z0),
      project(cam, RUNWAY.halfWidth, y, z1), project(cam, -RUNWAY.halfWidth, y, z1),
    ], i % 2 ? "#3c4652" : "#424e5c");
  }
  ctx.strokeStyle = "#f4f1e4"; ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    const a = project(cam, side * RUNWAY.halfWidth, y + 0.2, RUNWAY.zMin);
    const b = project(cam, side * RUNWAY.halfWidth, y + 0.2, RUNWAY.zMax);
    if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (let z = RUNWAY.zMin + 70; z < RUNWAY.zMax - 40; z += 110) {
    poly(ctx, [
      project(cam, -2.2, y + 0.25, z), project(cam, 2.2, y + 0.25, z),
      project(cam, 2.2, y + 0.25, z + 52), project(cam, -2.2, y + 0.25, z + 52),
    ], "#ffffff");
  }
  for (const endZ of [RUNWAY.zMin + 18, RUNWAY.zMax - 58]) {
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      poly(ctx, [
        project(cam, i * 8 - 2.4, y + 0.25, endZ), project(cam, i * 8 + 2.4, y + 0.25, endZ),
        project(cam, i * 8 + 2.4, y + 0.25, endZ + 40), project(cam, i * 8 - 2.4, y + 0.25, endZ + 40),
      ], "#ffffff");
    }
  }
  for (let z = RUNWAY.zMin; z <= RUNWAY.zMax; z += 92) {
    for (const side of [-1, 1]) {
      const p = project(cam, side * (RUNWAY.halfWidth + 7), y + 2, z);
      if (!p || p.forward > 3200) continue;
      const r = clamp(2.6 * p.scale, 1.2, 7);
      ctx.fillStyle = Math.floor(time * 2 + z / 92) % 2 ? "#ffe9a3" : "#ffb52e";
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  const label = project(cam, 0, y + 1, RUNWAY.zMin + 150);
  if (label && label.forward < 1500) {
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "700 " + clamp(30 * label.scale, 10, 54) + "px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("36", label.x, label.y);
  }
}
function drawBox(ctx, cam, x, z, w, d, h, wall, roof) {
  const base = groundHeight(x, z);
  const c = [
    [x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2],
  ];
  const top = c.map(([px, pz]) => project(cam, px, base + h, pz));
  const bot = c.map(([px, pz]) => project(cam, px, base, pz));
  if (top.some((p) => !p) || bot.some((p) => !p)) return;
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    poly(ctx, [bot[i], bot[j], top[j], top[i]], i % 2 ? wall : shade(wall, -18));
  }
  poly(ctx, top, roof);
  const ridgeA = project(cam, x - w / 2, base + h + h * 0.42, z);
  const ridgeB = project(cam, x + w / 2, base + h + h * 0.42, z);
  if (ridgeA && ridgeB) {
    poly(ctx, [top[3], top[2], ridgeB, ridgeA], roof);
    poly(ctx, [top[1], top[0], ridgeA, ridgeB], shade(roof, -24));
  }
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => clamp(v + amt, 0, 255);
  return "rgb(" + ch((n >> 16) & 255) + "," + ch((n >> 8) & 255) + "," + ch(n & 255) + ")";
}
export function drawBuildings(ctx, cam) {
  const items = [];
  for (let i = 0; i < 34; i++) {
    const x = 720 + (hash2(i, 31) - 0.5) * 760;
    const z = 760 + (hash2(i, 47) - 0.5) * 640;
    if (Math.hypot(x - 720, z - 760) < 90) continue;
    items.push({ x, z, w: 34 + hash2(i, 3) * 30, d: 30 + hash2(i, 5) * 26, h: 17 + hash2(i, 9) * 16,
      wall: ["#f2e3c2", "#e8d5b0", "#f6efe0", "#dfc49a"][i % 4],
      roof: ["#a84a32", "#8c3d2c", "#6e4a35", "#b45a38"][i % 4] });
  }
  items.push({ x: 150, z: -260, w: 110, d: 76, h: 34, wall: "#b9c4cc", roof: "#54626e" });
  items.push({ x: 165, z: -90, w: 96, d: 68, h: 30, wall: "#c8b490", roof: "#7a4a30" });
  items.push({ x: -150, z: 240, w: 88, d: 62, h: 28, wall: "#aebfc9", roof: "#48586a" });
  items.sort((a, b) => Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const b of items) {
    if (Math.hypot(b.x - cam.x, b.z - cam.z) > 3400) continue;
    drawBox(ctx, cam, b.x, b.z, b.w, b.d, b.h, b.wall, b.roof);
  }
  drawTower(ctx, cam);
  drawLighthouse(ctx, cam);
}
function drawTower(ctx, cam) {
  const x = 118, z = 90, base = groundHeight(x, z);
  const bot = project(cam, x, base, z), top = project(cam, x, base + 74, z);
  if (!bot || !top || bot.forward > 3000) return;
  const wBot = clamp(15 * bot.scale, 2, 42), wTop = clamp(20 * top.scale, 3, 54);
  poly(ctx, [
    { x: bot.x - wBot, y: bot.y }, { x: bot.x + wBot, y: bot.y },
    { x: top.x + wTop * 0.55, y: top.y + wTop * 0.7 }, { x: top.x - wTop * 0.55, y: top.y + wTop * 0.7 },
  ], "#e8e2d2");
  ctx.fillStyle = "#1d3a52";
  ctx.fillRect(top.x - wTop, top.y - wTop * 0.28, wTop * 2, wTop * 0.72);
  ctx.fillStyle = "#ffb52e";
  ctx.fillRect(top.x - wTop, top.y - wTop * 0.52, wTop * 2, wTop * 0.24);
}
function drawLighthouse(ctx, cam) {
  const x = -1430, z = 940, base = Math.max(4, groundHeight(x, z));
  const bot = project(cam, x, base, z), top = project(cam, x, base + 96, z);
  if (!bot || !top || bot.forward > 3800) return;
  for (let i = 0; i < 5; i++) {
    const y0 = bot.y + (top.y - bot.y) * (i / 5);
    const y1 = bot.y + (top.y - bot.y) * ((i + 1) / 5);
    const w = clamp((13 - i * 1.2) * bot.scale, 2, 34);
    ctx.fillStyle = i % 2 ? "#f4f1e4" : "#c93b2e";
    ctx.fillRect(bot.x - w / 2, y1, w, y0 - y1 + 1);
  }
  ctx.fillStyle = "#ffe9a3";
  ctx.beginPath(); ctx.arc(top.x, top.y - 4, clamp(7 * top.scale, 2, 16), 0, Math.PI * 2); ctx.fill();
}
export function drawTreesAndBoats(ctx, cam, plane, time) {
  const step = 190;
  const cx = Math.round(plane.x / step) * step, cz = Math.round(plane.z / step) * step;
  const trees = [];
  for (let gx = cx - 2400; gx < cx + 2400; gx += step) {
    for (let gz = cz - 2400; gz < cz + 2400; gz += step) {
      const r = hash2(gx / step, gz / step);
      if (r < 0.42) continue;
      const x = gx + r * 130, z = gz + hash2(gz, gx) * 130;
      const h = groundHeight(x, z);
      if (h < 8 || h > 210) continue;
      if (Math.abs(x) < 130 && Math.abs(z) < 800) continue;
      if (Math.hypot(x - 720, z - 760) < 330) continue;
      trees.push({ x, z, h, dist: Math.hypot(x - cam.x, z - cam.z), s: 0.8 + r * 0.7 });
    }
  }
  trees.sort((a, b) => b.dist - a.dist);
  for (const t of trees) {
    const base = project(cam, t.x, t.h, t.z);
    if (!base || base.forward > 3000) continue;
    const th = clamp(46 * t.s * base.scale, 3, 120);
    const tw = th * 0.34;
    ctx.fillStyle = "#5a4230";
    ctx.fillRect(base.x - tw * 0.08, base.y - th * 0.22, tw * 0.16, th * 0.22);
    ctx.fillStyle = t.dist > 1600 ? "#4a7350" : "#2f6b3a";
    ctx.beginPath();
    ctx.moveTo(base.x, base.y - th);
    ctx.lineTo(base.x - tw, base.y - th * 0.18);
    ctx.lineTo(base.x + tw, base.y - th * 0.18);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.moveTo(base.x, base.y - th);
    ctx.lineTo(base.x, base.y - th * 0.18);
    ctx.lineTo(base.x + tw, base.y - th * 0.18);
    ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 7; i++) {
    const x = 1500 + (hash2(i, 61) - 0.5) * 1200;
    const z = 1500 + (hash2(i, 67) - 0.5) * 880;
    const p = project(cam, x, 2, z);
    if (!p || p.forward > 3200) continue;
    const s = clamp(p.scale, 0.04, 1.4);
    ctx.fillStyle = "#f4f1e4";
    ctx.beginPath();
    ctx.moveTo(p.x - 26 * s, p.y); ctx.lineTo(p.x + 30 * s, p.y);
    ctx.lineTo(p.x + 18 * s, p.y + 8 * s); ctx.lineTo(p.x - 16 * s, p.y + 8 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 44 * s); ctx.lineTo(p.x, p.y); ctx.lineTo(p.x + 24 * s, p.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = Math.max(1, 2 * s);
    ctx.beginPath(); ctx.moveTo(p.x - 60 * s, p.y + 10 * s); ctx.lineTo(p.x - 24 * s, p.y + 9 * s); ctx.stroke();
  }
}
export function drawRings(ctx, cam, nextIndex, time) {
  const order = RING_COURSE.map((r, i) => ({ r, i, d: Math.hypot(r.x - cam.x, r.z - cam.z) }))
    .sort((a, b) => b.d - a.d);
  for (const { r, i } of order) {
    const center = project(cam, r.x, r.y, r.z);
    if (!center || center.forward > 5200) continue;
    const prev = RING_COURSE[(i + RING_COURSE.length - 1) % RING_COURSE.length];
    let ax = r.x - prev.x, az = r.z - prev.z;
    const len = Math.hypot(ax, az) || 1; ax /= len; az /= len;
    const px = -az, pz = ax;
    const pts = [];
    for (let k = 0; k <= 28; k++) {
      const a = (k / 28) * Math.PI * 2;
      const ox = px * Math.cos(a) * RING_RADIUS;
      const oz = pz * Math.cos(a) * RING_RADIUS;
      const oy = Math.sin(a) * RING_RADIUS;
      pts.push(project(cam, r.x + ox, r.y + oy, r.z + oz));
    }
    if (pts.some((p) => !p)) continue;
    const isNext = i === nextIndex;
    const done = i < nextIndex;
    const pulse = isNext ? 0.75 + 0.25 * Math.sin(time * 5) : 1;
    ctx.strokeStyle = done ? "rgba(87,227,137,0.5)" : isNext ? "#ffb52e" : "rgba(255,214,120,0.72)";
    ctx.lineWidth = clamp((isNext ? 10 : 6) * center.scale * pulse, 3, 18);
    ctx.beginPath();
    pts.forEach((p, k) => k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.stroke();
    ctx.strokeStyle = isNext ? "rgba(255,240,190,0.95)" : "rgba(255,255,255,0.35)";
    ctx.lineWidth = Math.max(1, ctx.lineWidth * 0.34);
    ctx.stroke();
    if (isNext) {
      for (let k = 0; k < 8; k++) {
        const a = time * 2.2 + k * Math.PI / 4;
        const p = project(cam, r.x + px * Math.cos(a) * RING_RADIUS, r.y + Math.sin(a) * RING_RADIUS, r.z + pz * Math.cos(a) * RING_RADIUS);
        if (!p) continue;
        ctx.fillStyle = "#fff3c4";
        ctx.beginPath(); ctx.arc(p.x, p.y, clamp(4 * p.scale, 1.5, 8), 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "rgba(16,35,60,0.78)";
      const label = (i + 1) + "  " + r.name;
      ctx.font = "700 19px system-ui, sans-serif";
      const tw = ctx.measureText(label).width + 22;
      roundRect(ctx, center.x - tw / 2, center.y - RING_RADIUS * center.scale - 46, tw, 30, 9);
      ctx.fill();
      ctx.fillStyle = "#ffe08a"; ctx.textAlign = "center";
      ctx.fillText(label, center.x, center.y - RING_RADIUS * center.scale - 25);
    }
  }
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
