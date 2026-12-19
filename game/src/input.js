// Keyboard and mouse controls, plus clickable menu buttons.
import { VIEW_H, VIEW_W, clamp } from "./config.js";

export function createInput(canvas, hooks) {
  const keys = new Set();
  const mouse = { x: VIEW_W / 2, y: VIEW_H / 2, active: false, down: false };
  const buttons = [];
  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * VIEW_W,
      y: (event.clientY - rect.top) / rect.height * VIEW_H,
    };
  }
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (!event.repeat) hooks.onKey(key);
    keys.add(key);
  });
  window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
  canvas.addEventListener("mousemove", (event) => {
    const p = toView(event);
    mouse.x = p.x; mouse.y = p.y; mouse.active = true;
  });
  canvas.addEventListener("mousedown", (event) => {
    const p = toView(event);
    mouse.down = true;
    for (const b of buttons) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        hooks.onButton(b.id);
        return;
      }
    }
    hooks.onCanvasPress();
  });
  window.addEventListener("mouseup", () => { mouse.down = false; });
  return {
    buttons,
    setButtons(list) { buttons.length = 0; buttons.push(...list); },
    read() {
      let pitch = 0, roll = 0, rudder = 0;
      if (keys.has("arrowup")) pitch += 1;
      if (keys.has("arrowdown")) pitch -= 1;
      if (keys.has("arrowleft")) roll -= 1;
      if (keys.has("arrowright")) roll += 1;
      if (keys.has("a")) rudder -= 1;
      if (keys.has("d")) rudder += 1;
      if (keys.has("w")) pitch += 0.7;
      if (keys.has("s")) pitch -= 0.7;
      if (mouse.active && hooks.mouseSteer()) {
        const mx = (mouse.x - VIEW_W / 2) / (VIEW_W * 0.34);
        const my = (VIEW_H * 0.52 - mouse.y) / (VIEW_H * 0.34);
        if (Math.abs(mx) > 0.08) roll += clamp(mx, -1, 1);
        if (Math.abs(my) > 0.08) pitch += clamp(my, -1, 1) * 0.85;
      }
      return {
        pitch: clamp(pitch, -1, 1),
        roll: clamp(roll, -1, 1),
        rudder,
        throttleUp: keys.has("shift") || keys.has("=") || keys.has("+"),
        throttleDown: keys.has("control") || keys.has("-") || keys.has("_"),
        brake: keys.has(" ") || keys.has("b"),
      };
    },
  };
}
export const CONTROL_LINES = [
  "Mouse — steer pitch and roll      Arrow keys — pitch and roll",
  "A / D — rudder      Shift / Ctrl — throttle up / down",
  "Space — wheel brake      C — camera      P — pause      R — restart      M — mute",
  "Take off north on Runway 36, thread all 12 golden rings, then land gently.",
];
