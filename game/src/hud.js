// HUD tapes, lit instrument panel, minimap and on-screen messages.
import { PALETTE, RING_RADIUS, VIEW_H, VIEW_W, clamp, formatTime, headingDeg } from "./config.js";
import { RING_COURSE, roundRect } from "./world.js";
import { groundHeight } from "./terrain.js";

export function drawHud(ctx, game) {
  const p = game.plane;
  drawHeadingTape(ctx, p);
  drawTape(ctx, 26, 150, "SPD", Math.round(p.speed * 1.944), "kt", p.speed * 1.944, 10);
  drawTape(ctx, VIEW_W - 118, 186, "ALT", Math.round(p.y * 3.281), "ft", p.y * 3.281, 100);
  drawMissionCard(ctx, game);
  drawMinimap(ctx, game);
  drawGuideArrow(ctx, game);
  drawInstrumentPanel(ctx, game);
  if (game.message && game.messageUntil > game.time) drawMessage(ctx, game.message);
  if (p.stalled) drawWarning(ctx, "STALL — nose down, add power");
  else if (game.state === "flying" && p.y - groundHeight(p.x, p.z) < 42 && p.vy < -7 && !p.onGround) {
    drawWarning(ctx, "SINK RATE — flare for landing");
  }
}
function drawHeadingTape(ctx, plane) {
  const hdg = headingDeg(plane.heading);
  const w = 430, x = VIEW_W / 2 - w / 2, y = 18;
  ctx.fillStyle = "rgba(10,24,42,0.72)";
  roundRect(ctx, x, y, w, 52, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = "center";
  for (let d = -60; d <= 60; d += 10) {
    const val = ((Math.round(hdg / 10) * 10 + d) % 360 + 360) % 360;
    const tx = VIEW_W / 2 + (d - (hdg - Math.round(hdg / 10) * 10)) * 3.4;
    if (tx < x + 14 || tx > x + w - 14) continue;
    const names = { 0: "N", 90: "E", 180: "S", 270: "W" };
    ctx.fillStyle = names[val] ? PALETTE.goldHot : "#dbe9f5";
    ctx.font = names[val] ? "800 21px system-ui, sans-serif" : "600 15px system-ui, sans-serif";
    ctx.fillText(names[val] || String(val / 10).padStart(2, "0"), tx, y + 24);
    ctx.fillRect(tx - 1, y + 31, 2, val % 30 === 0 ? 12 : 7);
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 10, y + 52); ctx.lineTo(VIEW_W / 2 + 10, y + 52); ctx.lineTo(VIEW_W / 2, y + 66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(10,24,42,0.85)";
  roundRect(ctx, VIEW_W / 2 - 58, y + 68, 116, 34, 9); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 23px system-ui, sans-serif";
  ctx.fillText("HDG " + String(Math.round(hdg) % 360).padStart(3, "0") + "°", VIEW_W / 2, y + 93);
}
function drawTape(ctx, x, y, label, value, unit, raw, step) {
  const w = 92, h = 300;
  ctx.fillStyle = "rgba(10,24,42,0.72)";
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = "800 17px system-ui, sans-serif";
  ctx.fillText(label, x + w / 2, y + 26);
  const mid = y + h / 2 + 8;
  for (let i = -5; i <= 5; i++) {
    const v = Math.round(raw / step) * step + i * step;
    if (v < 0) continue;
    const ty = mid - (v - raw) * (step >= 100 ? 0.42 : 2.1);
    if (ty < y + 42 || ty > y + h - 12) continue;
    ctx.fillStyle = "rgba(219,233,245,0.85)";
    ctx.font = "600 15px system-ui, sans-serif";
    ctx.fillText(String(v), x + w / 2, ty + 5);
    ctx.fillRect(x + 8, ty - 1, 12, 2);
    ctx.fillRect(x + w - 20, ty - 1, 12, 2);
  }
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, x + 6, mid - 24, w - 12, 48, 9); ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "900 27px system-ui, sans-serif";
  ctx.fillText(String(value), x + w / 2, mid + 4);
  ctx.font = "700 14px system-ui, sans-serif";
  ctx.fillText(unit, x + w / 2, mid + 20);
}
function drawMissionCard(ctx, game) {
  const x = 26, y = 18, w = 252, h = 112;
  ctx.fillStyle = "rgba(10,24,42,0.76)";
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,181,46,0.65)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.goldHot;
  ctx.font = "900 21px system-ui, sans-serif";
  ctx.fillText("EMBERWING GRAND TOUR", x + 16, y + 30);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 19px system-ui, sans-serif";
  const next = RING_COURSE[game.nextRing];
  ctx.fillText(next ? "Ring " + (game.nextRing + 1) + "/12 · " + next.name : "Land on Runway 36", x + 16, y + 60);
  ctx.font = "600 17px system-ui, sans-serif";
  ctx.fillStyle = "#cfe2f2";
  ctx.fillText("Time " + formatTime(game.elapsed) + "   Score " + Math.round(game.score), x + 16, y + 88);
}
function drawMinimap(ctx, game) {
  const x = VIEW_W - 218, y = 18, w = 192, h = 150;
  ctx.fillStyle = "rgba(10,24,42,0.76)";
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
  const map = (wx, wz) => [x + w / 2 + wx * 0.026, y + h / 2 - wz * 0.026];
  ctx.fillStyle = "#2f6f9e";
  const [lx, ly] = map(1500, 1500);
  ctx.beginPath(); ctx.ellipse(lx, ly, 27, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#3d7ca8";
  ctx.fillRect(x + 8, y + 10, 34, h - 20);
  ctx.strokeStyle = "#f4f1e4"; ctx.lineWidth = 5;
  const [rx0, ry0] = map(0, -620), [rx1, ry1] = map(0, 620);
  ctx.beginPath(); ctx.moveTo(rx0, ry0); ctx.lineTo(rx1, ry1); ctx.stroke();
  RING_COURSE.forEach((r, i) => {
    const [px, py] = map(r.x, r.z);
    ctx.fillStyle = i < game.nextRing ? PALETTE.good : i === game.nextRing ? PALETTE.gold : "rgba(255,255,255,0.65)";
    ctx.beginPath(); ctx.arc(px, py, i === game.nextRing ? 6 : 4, 0, Math.PI * 2); ctx.fill();
  });
  const [px, py] = map(game.plane.x, game.plane.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(game.plane.heading);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#cfe2f2"; ctx.font = "700 13px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("EMBER BAY", x + 12, y + h - 10);
}
function drawGuideArrow(ctx, game) {
  const target = RING_COURSE[game.nextRing] || { x: 0, z: 0, y: 40 };
  const dx = target.x - game.plane.x, dz = target.z - game.plane.z;
  const dist = Math.hypot(dx, dz);
  const bearing = Math.atan2(dx, dz);
  let rel = bearing - game.plane.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const x = VIEW_W / 2, y = 150;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rel);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(13, 12); ctx.lineTo(0, 5); ctx.lineTo(-13, 12); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(10,24,42,0.8)";
  roundRect(ctx, x - 62, y + 20, 124, 28, 8); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "800 16px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText((dist / 1000).toFixed(1) + " km", x, y + 40);
}
function gauge(ctx, x, y, r, label, value, min, max, unit, dangerFrom) {
  const t = clamp((value - min) / (max - min), 0, 1);
  const a0 = Math.PI * 0.78, a1 = Math.PI * 2.22;
  const glow = ctx.createRadialGradient(x, y, 4, x, y, r + 12);
  glow.addColorStop(0, "rgba(255,214,120,0.34)");
  glow.addColorStop(1, "rgba(255,214,120,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r + 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.gaugeFace;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#d8c690"; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = a0 + (a1 - a0) * (i / 10);
    const danger = dangerFrom !== undefined && min + (max - min) * (i / 10) >= dangerFrom;
    ctx.strokeStyle = danger ? PALETTE.bad : "#e8f2fa";
    ctx.lineWidth = i % 5 === 0 ? 3.4 : 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13));
    ctx.lineTo(x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5));
    ctx.stroke();
  }
  const na = a0 + (a1 - a0) * t;
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 4.5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(na) * (r - 16), y + Math.sin(na) * (r - 16)); ctx.stroke();
  ctx.fillStyle = "#f4f1e4";
  ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff"; ctx.font = "800 15px system-ui, sans-serif";
  ctx.fillText(label, x, y + r * 0.52);
  ctx.fillStyle = PALETTE.goldHot; ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText(unit, x, y + r * 0.52 + 17);
}
function attitudeGauge(ctx, x, y, r, plane) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y); ctx.rotate(-plane.roll);
  const off = clamp(plane.pitch * r * 1.5, -r, r);
  ctx.fillStyle = "#4d94c9"; ctx.fillRect(-r - 8, -r - 8 + off, (r + 8) * 2, r + 8);
  ctx.fillStyle = "#8a6a44"; ctx.fillRect(-r - 8, off, (r + 8) * 2, r + 8);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-r, off); ctx.lineTo(r, off); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "#d8c690"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 4.5; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - r * 0.62, y); ctx.lineTo(x - r * 0.18, y);
  ctx.moveTo(x + r * 0.18, y); ctx.lineTo(x + r * 0.62, y);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "800 13px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("ATTITUDE", x, y + r * 0.72);
}
function drawInstrumentPanel(ctx, game) {
  const p = game.plane;
  const w = 760, h = 140, x = VIEW_W / 2 - w / 2, y = VIEW_H - h - 8;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, "#223c5c"); grad.addColorStop(1, "#101f33");
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "rgba(255,214,120,0.16)";
  roundRect(ctx, x + 10, y + 8, w - 20, 26, 12); ctx.fill();
  ctx.fillStyle = PALETTE.goldHot; ctx.font = "900 17px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("EW-9  INSTRUMENTS  ·  ALT " + Math.round(p.y * 3.281) + " FT  ·  SPD " +
    Math.round(p.speed * 1.944) + " KT  ·  HDG " + String(Math.round(headingDeg(p.heading)) % 360).padStart(3, "0") + "°",
    VIEW_W / 2, y + 27);
  const gy = y + 90, r = 40;
  gauge(ctx, x + 78, gy, r, "AIRSPEED", p.speed * 1.944, 0, 180, Math.round(p.speed * 1.944) + " kt", 150);
  attitudeGauge(ctx, x + 196, gy, r, p);
  gauge(ctx, x + 314, gy, r, "ALTIMETER", (p.y * 3.281) % 1000, 0, 1000, Math.round(p.y * 3.281) + " ft");
  gauge(ctx, x + 432, gy, r, "HEADING", headingDeg(p.heading), 0, 360, Math.round(headingDeg(p.heading)) + "°");
  gauge(ctx, x + 550, gy, r, "VERT SPEED", p.vy * 196.85, -2000, 2000, Math.round(p.vy * 196.85) + " fpm");
  gauge(ctx, x + 668, gy, r, "THROTTLE", p.throttle * 100, 0, 100, Math.round(p.throttle * 100) + " %", 92);
}
function drawMessage(ctx, text) {
  ctx.font = "900 34px system-ui, sans-serif";
  const w = ctx.measureText(text).width + 54;
  ctx.fillStyle = "rgba(10,24,42,0.84)";
  roundRect(ctx, VIEW_W / 2 - w / 2, 512, w, 52, 16); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.fillText(text, VIEW_W / 2, 548);
}
function drawWarning(ctx, text) {
  ctx.font = "900 27px system-ui, sans-serif";
  const w = ctx.measureText(text).width + 48;
  ctx.fillStyle = "rgba(140,24,16,0.88)";
  roundRect(ctx, VIEW_W / 2 - w / 2, 262, w, 48, 14); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.fillText(text, VIEW_W / 2, 295);
}
export { RING_RADIUS };
