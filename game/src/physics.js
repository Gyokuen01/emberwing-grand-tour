// Flight model: throttle, lift, stall, wind, ground handling and landing grade.
import { GRAVITY, RUNWAY, clamp, wrapAngle } from "./config.js";
import { groundHeight } from "./terrain.js";

export function freshPlane() {
  return {
    x: 0, y: 8.2, z: -520, heading: 0, pitch: 0, roll: 0,
    speed: 0, vy: 0, throttle: 0, yawRate: 0,
    onGround: true, airborneOnce: false, stalled: false,
  };
}
export function stepPlane(plane, input, dt, wind, time) {
  const gust = Math.sin(time * 0.9) * wind.gust + Math.sin(time * 2.7) * wind.gust * 0.35;
  if (input.throttleUp) plane.throttle = clamp(plane.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) plane.throttle = clamp(plane.throttle - dt * 0.7, 0, 1);
  const targetRoll = clamp(input.roll, -1, 1) * 1.05;
  plane.roll += (targetRoll - plane.roll) * clamp(dt * 3.4, 0, 1);
  const pitchInput = clamp(input.pitch, -1, 1);
  if (!plane.onGround) {
    plane.pitch = clamp(plane.pitch + pitchInput * dt * 0.85, -0.72, 0.62);
    if (Math.abs(pitchInput) < 0.04) plane.pitch += (0.02 - plane.pitch) * dt * 0.55;
  } else {
    plane.pitch = plane.speed > 31 && pitchInput > 0.12 ? clamp(plane.pitch + dt * 0.5, 0, 0.24) : 0;
  }
  const rudder = clamp(input.rudder, -1, 1);
  plane.yawRate = plane.onGround
    ? rudder * clamp(plane.speed / 26, 0, 1) * 0.34
    : -Math.tan(clamp(plane.roll, -1, 1)) * GRAVITY / Math.max(24, plane.speed) + rudder * 0.12;
  plane.heading = wrapAngle(plane.heading + plane.yawRate * dt);
  const thrust = plane.throttle * 30;
  const drag = 0.0038 * plane.speed * plane.speed + (input.brake && plane.onGround ? 14 : 0);
  const slope = plane.onGround ? 0 : Math.sin(plane.pitch) * GRAVITY * 1.55;
  plane.speed = clamp(plane.speed + (thrust - drag - slope) * dt, 0, 96);
  const liftSpeed = 30;
  plane.stalled = !plane.onGround && plane.speed < liftSpeed - 3;
  if (plane.onGround) {
    plane.vy = 0;
    plane.y = groundHeight(plane.x, plane.z) + 2.2;
    if (plane.speed > liftSpeed && plane.pitch > 0.07) {
      plane.onGround = false;
      plane.airborneOnce = true;
      plane.vy = 3.2;
    }
  } else {
    const climb = Math.sin(plane.pitch) * plane.speed;
    const liftSink = plane.speed < liftSpeed ? (liftSpeed - plane.speed) * 0.55 : 0;
    plane.vy += ((climb - liftSink) - plane.vy) * clamp(dt * 1.9, 0, 1);
    if (plane.stalled) plane.pitch = clamp(plane.pitch - dt * 0.42, -0.72, 0.62);
    plane.y += plane.vy * dt + gust * dt * 0.24;
  }
  const fx = Math.sin(plane.heading), fz = Math.cos(plane.heading);
  const horizontal = plane.speed * Math.cos(plane.pitch);
  plane.x += (fx * horizontal + wind.x + gust * 0.35) * dt;
  plane.z += (fz * horizontal + wind.z) * dt;
  plane.x = clamp(plane.x, -5200, 5200);
  plane.z = clamp(plane.z, -5200, 5200);
  plane.y = Math.min(plane.y, 1500);
  return plane;
}
export function groundContact(plane) {
  const ground = groundHeight(plane.x, plane.z);
  if (plane.onGround || plane.y > ground + 2.4) return null;
  const onRunway = Math.abs(plane.x - RUNWAY.x) <= RUNWAY.halfWidth &&
    plane.z >= RUNWAY.zMin && plane.z <= RUNWAY.zMax;
  const headingAlong = Math.min(Math.abs(wrapAngle(plane.heading)), Math.abs(wrapAngle(plane.heading - Math.PI)));
  const gentle = plane.vy > -4.6 && Math.abs(plane.roll) < 0.34 && plane.speed < 58;
  if (onRunway && gentle && headingAlong < 0.42) {
    return { kind: "landing", grade: gradeLanding(plane) };
  }
  if (!onRunway && plane.vy > -3.2 && plane.speed < 34 && Math.abs(plane.roll) < 0.3 && ground > 2) {
    return { kind: "rough", grade: gradeLanding(plane) };
  }
  return { kind: "crash", reason: crashReason(plane, onRunway, headingAlong) };
}
function crashReason(plane, onRunway, headingAlong) {
  if (plane.vy <= -7) return "You hit the ground far too hard.";
  if (Math.abs(plane.roll) >= 0.5) return "A wingtip caught the ground.";
  if (onRunway && headingAlong >= 0.42) return "You landed across the runway, not along it.";
  if (plane.speed >= 62) return "Too fast to stop — the airframe gave up.";
  return "The Emberwing came down outside the runway.";
}
export function gradeLanding(plane) {
  const centerline = Math.abs(plane.x - RUNWAY.x);
  const sink = Math.abs(Math.min(0, plane.vy));
  const speedKt = plane.speed * 1.944;
  let score = 1000;
  score -= centerline * 11;
  score -= sink * 95;
  score -= Math.max(0, speedKt - 72) * 7;
  score -= Math.abs(plane.roll) * 420;
  score = Math.round(clamp(score, 60, 1000));
  const label = score >= 880 ? "Silk landing" : score >= 720 ? "Smooth landing" :
    score >= 520 ? "Firm arrival" : score >= 320 ? "Heavy landing" : "Bounced it in";
  return { score, label, centerline, sink, speedKt };
}
