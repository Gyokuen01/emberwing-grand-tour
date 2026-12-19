// Emberwing Grand Tour — game state, rendering loop, menus and scoring.
import { COURSE_PAR_SECONDS, DIFFICULTIES, PALETTE, RING_RADIUS, VIEW_H, VIEW_W, clamp, formatTime } from "./config.js";
import { drawSky, groundHeight } from "./terrain.js";
import { RING_COURSE, drawBuildings, drawRings, drawRunway, drawTerrainMesh, drawTreesAndBoats, makeCamera, roundRect } from "./world.js";
import { drawAircraft } from "./aircraft.js";
import { drawHud } from "./hud.js";
import { freshPlane, groundContact, stepPlane } from "./physics.js";
import { CONTROL_LINES, createInput } from "./input.js";
import { createAudio } from "./audio.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const audio = createAudio();
const game = {
  state: "menu", plane: freshPlane(), nextRing: 0, score: 0, elapsed: 0,
  time: 0, difficulty: 1, camera: "chase", message: "", messageUntil: 0,
  result: null, best: Number(localStorage.getItem("emberwing-best") || 0),
  shot: new URLSearchParams(location.search).get("shot"),
};
document.body.classList.add("playing");

function say(text, seconds) {
  game.message = text;
  game.messageUntil = game.time + (seconds || 2.6);
}
function windVector() {
  const d = DIFFICULTIES[game.difficulty];
  return { x: d.wind * 0.72, z: -d.wind * 0.45, gust: d.gust };
}
function startFlight() {
  game.plane = freshPlane();
  game.nextRing = 0; game.score = 0; game.elapsed = 0; game.result = null;
  game.state = "flying";
  audio.unlock(); audio.click();
  say("Full throttle with Shift — rotate at 65 kt", 4);
}
function finishFlight(kind, detail) {
  const d = DIFFICULTIES[game.difficulty];
  const timeBonus = Math.max(0, Math.round((COURSE_PAR_SECONDS - game.elapsed) * 6));
  const landingScore = detail && detail.grade ? detail.grade.score : 0;
  const complete = game.nextRing >= RING_COURSE.length && kind === "landing";
  let total = Math.round((game.score + (complete ? timeBonus : 0) + landingScore) * d.scoreMul);
  if (kind === "crash") total = Math.round(game.score * 0.4);
  game.result = { kind, detail, timeBonus, landingScore, total, complete };
  game.state = kind === "crash" ? "crashed" : "finished";
  if (total > game.best) {
    game.best = total;
    localStorage.setItem("emberwing-best", String(total));
  }
  if (kind === "crash") audio.crash();
  else { audio.touchdown(); if (complete) audio.fanfare(); }
}
const input = createInput(canvas, {
  mouseSteer: () => game.state === "flying",
  onCanvasPress() { audio.unlock(); },
  onButton(id) {
    audio.unlock(); audio.click();
    if (id === "start" || id === "again") startFlight();
    if (id.startsWith("diff-")) game.difficulty = Number(id.slice(5));
    if (id === "resume") game.state = "flying";
    if (id === "menu") { game.state = "menu"; game.plane = freshPlane(); }
  },
  onKey(key) {
    audio.unlock();
    if (key === "enter" && game.state !== "flying") startFlight();
    if (key === "r" && game.state !== "menu") startFlight();
    if (key === "p" || key === "escape") {
      if (game.state === "flying") game.state = "paused";
      else if (game.state === "paused") game.state = "flying";
    }
    if (key === "c") {
      game.camera = game.camera === "chase" ? "close" : game.camera === "close" ? "cockpit" : "chase";
      say("Camera: " + game.camera, 1.4);
    }
    if (key === "m") say(audio.toggleMute() ? "Sound off" : "Sound on", 1.4);
    if (key === "1" || key === "2" || key === "3") {
      if (game.state === "menu") game.difficulty = Number(key) - 1;
    }
  },
});

function update(dt) {
  if (game.state !== "flying" || game.shot) return;
  game.elapsed += dt;
  const controls = input.read();
  const wasGround = game.plane.onGround;
  stepPlane(game.plane, controls, dt, windVector(), game.time);
  if (wasGround && !game.plane.onGround) say("Airborne — climb to Ring 1, Departure Gate", 3);
  const ring = RING_COURSE[game.nextRing];
  if (ring && !game.plane.onGround) {
    const dist = Math.hypot(game.plane.x - ring.x, game.plane.y - ring.y, game.plane.z - ring.z);
    if (dist < RING_RADIUS * 0.94) {
      const centreBonus = Math.round(clamp(260 - dist * 4, 40, 260));
      game.score += 500 + centreBonus;
      game.nextRing += 1;
      audio.ring();
      say(game.nextRing >= RING_COURSE.length
        ? "All 12 rings! Land gently on Runway 36"
        : "Ring " + game.nextRing + "/12 — +" + (500 + centreBonus), 2.8);
    }
  }
  const contact = groundContact(game.plane);
  if (contact) {
    game.plane.y = groundHeight(game.plane.x, game.plane.z) + 2.2;
    if (contact.kind === "landing" && game.nextRing < RING_COURSE.length && game.plane.speed > 12) {
      game.plane.onGround = true;
      game.plane.vy = 0;
      say("Touchdown — keep rolling or take off again for the rings", 3);
    } else if (contact.kind === "landing" && game.nextRing < RING_COURSE.length && game.elapsed < 20) {
      game.plane.onGround = true;
      game.plane.vy = 0;
    } else {
      game.plane.onGround = true;
      finishFlight(contact.kind, contact);
    }
  }
  if (game.plane.onGround && game.plane.airborneOnce && game.nextRing >= RING_COURSE.length && game.plane.speed < 9) {
    finishFlight("landing", { grade: { score: 420, label: "Rolled to a stop" } });
  }
  audio.update(game.plane, true);
}

function render() {
  const plane = game.plane;
  const cam = makeCamera(plane);
  const sunBearing = 2.25 - plane.heading;
  const sunX = VIEW_W / 2 + Math.sin(sunBearing) * 620;
  const sunY = cam.horizonY - 235;
  drawSky(ctx, VIEW_W, VIEW_H, cam.horizonY, sunX, sunY, game.time);
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.rotate(-plane.roll * 0.46);
  ctx.translate(-VIEW_W / 2, -VIEW_H / 2);
  drawTerrainMesh(ctx, cam, plane);
  drawRunway(ctx, cam, game.time);
  drawBuildings(ctx, cam);
  drawTreesAndBoats(ctx, cam, plane, game.time);
  drawRings(ctx, cam, game.nextRing, game.time);
  ctx.restore();
  drawAircraft(ctx, plane, game.time, game.camera);
  if (game.state !== "menu") drawHud(ctx, game);
  if (game.state === "menu") drawMenu();
  if (game.state === "paused") drawPaused();
  if (game.state === "finished" || game.state === "crashed") drawResult();
  drawCornerHelp();
}
function button(id, x, y, w, h, label, active) {
  ctx.fillStyle = active ? PALETTE.gold : "rgba(22,40,63,0.92)";
  roundRect(ctx, x, y, w, h, 13); ctx.fill();
  ctx.strokeStyle = active ? "#fff3c4" : PALETTE.panelEdge; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = active ? PALETTE.ink : "#ffffff";
  ctx.font = "800 21px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
  return { id, x, y, w, h };
}
function panel(x, y, w, h) {
  ctx.fillStyle = "rgba(9,22,40,0.86)";
  roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = "rgba(255,181,46,0.75)"; ctx.lineWidth = 3; ctx.stroke();
}
function drawMenu() {
  panel(240, 54, 800, 560);
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.goldHot;
  ctx.font = "900 58px system-ui, sans-serif";
  ctx.fillText("EMBERWING", VIEW_W / 2, 132);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 40px system-ui, sans-serif";
  ctx.fillText("GRAND TOUR", VIEW_W / 2, 180);
  ctx.font = "600 20px system-ui, sans-serif";
  ctx.fillStyle = "#cfe2f2";
  ctx.fillText("Take off from Ember Bay, thread 12 golden rings over the lake,", VIEW_W / 2, 222);
  ctx.fillText("village and alpine ridge — then grease the landing.", VIEW_W / 2, 250);
  const buttons = [];
  DIFFICULTIES.forEach((d, i) => {
    buttons.push(button("diff-" + i, 330 + i * 215, 286, 195, 54,
      (i + 1) + "  " + d.label, game.difficulty === i));
  });
  buttons.push(button("start", VIEW_W / 2 - 170, 368, 340, 68, "▶  START FLIGHT", true));
  ctx.fillStyle = "#e8f2fa";
  ctx.font = "600 18px system-ui, sans-serif";
  CONTROL_LINES.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 478 + i * 30));
  if (game.best > 0) {
    ctx.fillStyle = PALETTE.goldHot;
    ctx.font = "800 19px system-ui, sans-serif";
    ctx.fillText("Best tour score: " + game.best, VIEW_W / 2, 596);
  }
  input.setButtons(buttons);
}
function drawPaused() {
  panel(440, 220, 400, 270);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 42px system-ui, sans-serif";
  ctx.fillText("PAUSED", VIEW_W / 2, 292);
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.fillStyle = "#cfe2f2";
  ctx.fillText("Ring " + Math.min(12, game.nextRing + 1) + " of 12 · " + formatTime(game.elapsed), VIEW_W / 2, 330);
  input.setButtons([
    button("resume", VIEW_W / 2 - 130, 356, 260, 56, "RESUME", true),
    button("again", VIEW_W / 2 - 130, 424, 260, 52, "RESTART", false),
  ]);
}
function drawResult() {
  const r = game.result;
  panel(330, 92, 620, 520);
  ctx.textAlign = "center";
  ctx.fillStyle = r.kind === "crash" ? PALETTE.bad : PALETTE.goldHot;
  ctx.font = "900 44px system-ui, sans-serif";
  ctx.fillText(r.kind === "crash" ? "CRASHED" : r.complete ? "GRAND TOUR COMPLETE!" : "TOUR OVER", VIEW_W / 2, 162);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 21px system-ui, sans-serif";
  const lines = [];
  if (r.kind === "crash") lines.push(r.detail.reason);
  else if (r.detail && r.detail.grade) lines.push(r.detail.grade.label + " — landing " + r.landingScore + " pts");
  lines.push("Rings threaded: " + game.nextRing + " / 12");
  lines.push("Flight time: " + formatTime(game.elapsed) + (r.timeBonus ? "  (time bonus +" + r.timeBonus + ")" : ""));
  lines.push("Ring score: " + Math.round(game.score));
  lines.push("Difficulty: " + DIFFICULTIES[game.difficulty].label + " ×" + DIFFICULTIES[game.difficulty].scoreMul);
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 222 + i * 38));
  ctx.fillStyle = PALETTE.gold;
  ctx.font = "900 54px system-ui, sans-serif";
  ctx.fillText(String(r.total), VIEW_W / 2, 452);
  ctx.fillStyle = "#cfe2f2";
  ctx.font = "700 18px system-ui, sans-serif";
  ctx.fillText("TOTAL SCORE" + (game.best ? "   ·   BEST " + game.best : ""), VIEW_W / 2, 484);
  const stars = r.complete ? (r.total > 9000 ? "★★★" : r.total > 7000 ? "★★☆" : "★☆☆") : "☆☆☆";
  ctx.fillStyle = PALETTE.goldHot;
  ctx.font = "900 40px system-ui, sans-serif";
  ctx.fillText(stars, VIEW_W / 2, 536);
  input.setButtons([
    button("again", VIEW_W / 2 - 270, 556, 250, 54, "FLY AGAIN", true),
    button("menu", VIEW_W / 2 + 20, 556, 250, 54, "MAIN MENU", false),
  ]);
}
function drawCornerHelp() {
  if (game.state === "menu" || game.shot) return;
  ctx.fillStyle = "rgba(10,24,42,0.66)";
  roundRect(ctx, 18, VIEW_H - 44, 520, 32, 9); ctx.fill();
  ctx.fillStyle = "#dbe9f5";
  ctx.font = "600 15px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("Mouse/arrows steer · Shift/Ctrl throttle · Space brake · C camera · P pause · R restart", 30, VIEW_H - 23);
}

function applyShotPose(name) {
  const poses = {
    cover: { x: -210, y: 172, z: 1080, heading: 0.15, pitch: 0.07, roll: -0.24, speed: 59, throttle: 0.84, vy: 4, nextRing: 0, score: 0, elapsed: 41, camera: "chase", msg: "Ring 1 ahead — Departure Gate" },
    ring: { x: 1160, y: 296, z: 2240, heading: 1.28, pitch: 0.05, roll: 0.38, speed: 63, throttle: 0.88, vy: 3, nextRing: 2, score: 1580, elapsed: 86, camera: "chase", msg: "Ring 2 cleared! +760" },
    landing: { x: 14, y: 74, z: -980, heading: 0.01, pitch: -0.09, roll: 0.05, speed: 37, throttle: 0.24, vy: -2.4, nextRing: 12, score: 8640, elapsed: 196, camera: "chase", msg: "Finals — Runway 36, flare gently" },
    cockpit: { x: -1240, y: 282, z: -430, heading: -0.42, pitch: 0.03, roll: -0.3, speed: 61, throttle: 0.8, vy: 2, nextRing: 9, score: 6980, elapsed: 158, camera: "cockpit", msg: "Lighthouse Gate ahead" },
  };
  const pose = poses[name] || poses.cover;
  Object.assign(game.plane, pose, { onGround: false, airborneOnce: true, stalled: false, yawRate: 0 });
  game.nextRing = pose.nextRing;
  game.score = pose.score;
  game.elapsed = pose.elapsed;
  game.camera = pose.camera;
  game.state = "flying";
  game.time = 12.4;
  say(pose.msg, 999);
}
if (game.shot) applyShotPose(game.shot);

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!game.shot) game.time += dt;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__emberwing = game;
