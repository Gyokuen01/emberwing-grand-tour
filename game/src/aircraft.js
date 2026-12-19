// The Emberwing EW-9 drawn as a detailed chase-view aircraft.
import { VIEW_H, VIEW_W, clamp } from "./config.js";

export function drawAircraft(ctx, plane, time, cameraMode) {
  if (cameraMode === "cockpit") { drawCockpitFrame(ctx, plane, time); return; }
  const cx = VIEW_W / 2 + plane.roll * 46;
  const cy = VIEW_H * 0.585 - plane.pitch * 90 + Math.sin(time * 7) * (plane.speed > 4 ? 1.6 : 0);
  const s = cameraMode === "close" ? 1.22 : 1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.82);
  ctx.scale(s, s);
  drawShadowGlow(ctx);
  drawWings(ctx, plane);
  drawTail(ctx, plane);
  drawFuselage(ctx, plane);
  drawCanopy(ctx, plane);
  drawPropeller(ctx, plane, time);
  drawNavLights(ctx, time);
  ctx.restore();
}
function drawShadowGlow(ctx) {
  const g = ctx.createRadialGradient(0, 26, 10, 0, 26, 300);
  g.addColorStop(0, "rgba(10,25,45,0.30)");
  g.addColorStop(1, "rgba(10,25,45,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 30, 305, 74, 0, 0, Math.PI * 2); ctx.fill();
}
function drawWings(ctx, plane) {
  const flex = clamp(Math.abs(plane.roll) * 14, 0, 16);
  for (const side of [-1, 1]) {
    const tipX = side * 292, tipY = -34 - flex;
    const grad = ctx.createLinearGradient(0, 0, tipX, tipY);
    grad.addColorStop(0, "#d94f30");
    grad.addColorStop(0.55, "#ef6a3a");
    grad.addColorStop(1, "#f7f0dd");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 26, -6);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(tipX - side * 14, tipY + 30);
    ctx.lineTo(side * 30, 34);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(90,35,20,0.55)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#17324f";
    ctx.beginPath();
    ctx.moveTo(side * 196, tipY + 22);
    ctx.lineTo(side * 278, tipY + 27);
    ctx.lineTo(side * 272, tipY + 40);
    ctx.lineTo(side * 198, tipY + 36);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = "800 21px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.save();
    ctx.translate(side * 150, tipY + 24);
    ctx.rotate(side * -0.055);
    ctx.fillText(side < 0 ? "EW" : "9", 0, 0);
    ctx.restore();
  }
}
function drawTail(ctx, plane) {
  const rudder = clamp(plane.yawRate * 220, -20, 20);
  ctx.fillStyle = "#f7f0dd";
  ctx.beginPath();
  ctx.moveTo(-118, 58); ctx.lineTo(118, 58); ctx.lineTo(96, 84); ctx.lineTo(-96, 84);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,35,20,0.5)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#d94f30";
  ctx.beginPath();
  ctx.moveTo(-118, 58); ctx.lineTo(-58, 58); ctx.lineTo(-66, 84); ctx.lineTo(-96, 84);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(118, 58); ctx.lineTo(58, 58); ctx.lineTo(66, 84); ctx.lineTo(96, 84);
  ctx.closePath(); ctx.fill();
  const fin = ctx.createLinearGradient(0, -96, 0, 70);
  fin.addColorStop(0, "#f7f0dd"); fin.addColorStop(1, "#d94f30");
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-13 + rudder * 0.25, 66);
  ctx.quadraticCurveTo(-16, -38, 4 + rudder, -98);
  ctx.quadraticCurveTo(30 + rudder, -92, 24, -30);
  ctx.lineTo(17, 66);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#17324f";
  ctx.font = "800 25px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("9", 5 + rudder * 0.6, -34);
}
function drawFuselage(ctx, plane) {
  const body = ctx.createLinearGradient(-58, 0, 58, 0);
  body.addColorStop(0, "#b83c26");
  body.addColorStop(0.28, "#ef6a3a");
  body.addColorStop(0.5, "#ffd9a8");
  body.addColorStop(0.72, "#ef6a3a");
  body.addColorStop(1, "#a93420");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-34, 82);
  ctx.quadraticCurveTo(-58, 8, -40, -72);
  ctx.quadraticCurveTo(-24, -122, 0, -128);
  ctx.quadraticCurveTo(24, -122, 40, -72);
  ctx.quadraticCurveTo(58, 8, 34, 82);
  ctx.quadraticCurveTo(0, 96, -34, 82);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,35,20,0.6)"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#17324f";
  ctx.beginPath(); ctx.ellipse(0, 62, 30, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffb52e";
  ctx.fillRect(-42, 18, 84, 9);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = "800 17px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("EMBERWING", 0, 48);
  if (plane.throttle > 0.55 && plane.speed < 46) {
    ctx.fillStyle = "rgba(240,240,240,0.35)";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(-30 - i * 9, 76 + i * 7, 7 + i * 3, 4 + i * 2, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
function drawCanopy(ctx, plane) {
  const glass = ctx.createLinearGradient(-34, -108, 34, -28);
  glass.addColorStop(0, "#bfeaff");
  glass.addColorStop(0.45, "#3d7ca8");
  glass.addColorStop(1, "#17324f");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-31, -24);
  ctx.quadraticCurveTo(-36, -86, 0, -104);
  ctx.quadraticCurveTo(36, -86, 31, -24);
  ctx.quadraticCurveTo(0, -10, -31, -24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#f7f0dd"; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-18, -88); ctx.quadraticCurveTo(-6, -58, -12, -32); ctx.stroke();
  ctx.fillStyle = "#f2c49b";
  ctx.beginPath(); ctx.arc(0, -52, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#17324f";
  ctx.beginPath(); ctx.arc(0, -58, 13, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-13, -60, 26, 6);
}
function drawPropeller(ctx, plane, time) {
  const spin = plane.throttle * 42 + plane.speed * 0.22;
  ctx.save();
  ctx.translate(0, -126);
  ctx.fillStyle = "rgba(230,240,248,0.20)";
  ctx.beginPath(); ctx.ellipse(0, 0, 118, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 118, 17, 0, 0, Math.PI * 2); ctx.stroke();
  if (spin < 9) {
    ctx.rotate(time * (2 + spin));
    ctx.fillStyle = "#2b2f36";
    for (const a of [0, Math.PI]) {
      ctx.save(); ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(58, 0, 58, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffb52e"; ctx.fillRect(102, -7, 13, 14);
      ctx.restore();
    }
  }
  const hub = ctx.createRadialGradient(-5, -5, 2, 0, 0, 22);
  hub.addColorStop(0, "#ffe9a3"); hub.addColorStop(1, "#c93b2e");
  ctx.fillStyle = hub;
  ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawNavLights(ctx, time) {
  const blink = Math.sin(time * 6) > 0.35;
  const lights = [
    { x: -292, y: -30, c: "#ff3b30" },
    { x: 292, y: -30, c: "#35e065" },
    { x: 0, y: 88, c: blink ? "#ffffff" : "#9fb6c9" },
  ];
  for (const l of lights) {
    const g = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, 24);
    g.addColorStop(0, l.c); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(l.x, l.y, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = l.c;
    ctx.beginPath(); ctx.arc(l.x, l.y, 5.5, 0, Math.PI * 2); ctx.fill();
  }
}
function drawCockpitFrame(ctx, plane, time) {
  ctx.fillStyle = "#14263c";
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H); ctx.lineTo(0, VIEW_H * 0.62);
  ctx.quadraticCurveTo(VIEW_W * 0.24, VIEW_H * 0.78, VIEW_W * 0.38, VIEW_H * 0.80);
  ctx.lineTo(VIEW_W * 0.62, VIEW_H * 0.80);
  ctx.quadraticCurveTo(VIEW_W * 0.76, VIEW_H * 0.78, VIEW_W, VIEW_H * 0.62);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#3d5a7d"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(70, VIEW_H * 0.66); ctx.lineTo(430, VIEW_H * 0.80); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(VIEW_W - 70, VIEW_H * 0.66); ctx.lineTo(VIEW_W - 430, VIEW_H * 0.80); ctx.stroke();
  ctx.fillStyle = "rgba(255,181,46,0.9)";
  ctx.font = "800 22px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("EMBERWING EW-9  ·  COCKPIT", VIEW_W / 2, VIEW_H * 0.845);
  drawPropellerAt(ctx, VIEW_W / 2, VIEW_H * 0.70, plane, time);
}
function drawPropellerAt(ctx, x, y, plane, time) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(230,240,248,0.16)";
  ctx.beginPath(); ctx.ellipse(0, 0, 210, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 210, 26, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#ef6a3a";
  ctx.beginPath(); ctx.ellipse(0, 6, 34, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
