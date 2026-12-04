// The survey ship SV Kestrel: a dart hull with swept solar wings and a survey dish, so
// its silhouette reads at a glance. Thrust has inertia and drift; the ship turns to face
// where it is going, and its engines flare while it burns fuel.
import { SHIP } from './config.js';

/** A fresh ship, parked just off the star's corona, nose pointing at the nearest world. */
export function createShip() {
  return {
    x: 560, y: -80, vx: 0, vy: 0, angle: -0.4,
    thrusting: false, thrustX: 0, thrustY: 0,
    hull: SHIP.hull, fuel: 100, ore: 0, data: 0,
    scannedCount: 0, harvestedTotal: 0,
  };
}

/**
 * Steer the ship for one fixed step. `input` is {x, y} thrust in -1..1 each way.
 * Returns the fuel burned this step.
 */
export function stepShip(ship, input, dt) {
  const magnitude = Math.hypot(input.x, input.y);
  ship.thrusting = magnitude > 0.05 && ship.fuel > 0;
  if (ship.thrusting) {
    const nx = input.x / Math.max(1, magnitude);
    const ny = input.y / Math.max(1, magnitude);
    ship.vx += nx * SHIP.accel * dt;
    ship.vy += ny * SHIP.accel * dt;
    ship.thrustX = nx;
    ship.thrustY = ny;
  }
  // Drag keeps top speed sane and makes the ship drift when the engines cut.
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const speedNow = Math.hypot(ship.vx, ship.vy);
  if (speedNow > 24) ship.angle = Math.atan2(ship.vy, ship.vx);
  return ship.thrusting ? SHIP.thrustFuel * dt : 0;
}

/** Draw the ship at the origin, nose pointing +x, scaled by `scale`. */
export function drawShip(ctx, ship, time, scale = 1) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.scale(scale, scale);
  const flame = ship.thrusting ? 1 + 0.25 * Math.sin(time * 40) : 0;
  if (flame > 0) {
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.lineTo(-14 - 16 * flame, 0);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fillStyle = '#ffb347';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -3);
    ctx.lineTo(-14 - 9 * flame, 0);
    ctx.lineTo(-14, 3);
    ctx.closePath();
    ctx.fillStyle = '#fff3c4';
    ctx.fill();
  }
  // Swept solar wings.
  ctx.beginPath();
  ctx.moveTo(-2, -4);
  ctx.lineTo(-16, -20);
  ctx.lineTo(-20, -20);
  ctx.lineTo(-10, -3);
  ctx.closePath();
  ctx.moveTo(-2, 4);
  ctx.lineTo(-16, 20);
  ctx.lineTo(-20, 20);
  ctx.lineTo(-10, 3);
  ctx.closePath();
  ctx.fillStyle = '#2b4a7a';
  ctx.fill();
  ctx.strokeStyle = '#6fd3ff';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Dart hull.
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(4, -7);
  ctx.lineTo(-14, -6);
  ctx.lineTo(-18, 0);
  ctx.lineTo(-14, 6);
  ctx.lineTo(4, 7);
  ctx.closePath();
  ctx.fillStyle = '#cfe3ff';
  ctx.fill();
  ctx.strokeStyle = '#ff9d4d';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Survey dish on the spine, sweeping slowly.
  ctx.beginPath();
  ctx.arc(2, 0, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ff9d4d';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(2 + 9 * Math.cos(time * 1.4), 9 * Math.sin(time * 1.4));
  ctx.strokeStyle = '#6fd3ff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Cockpit glint.
  ctx.beginPath();
  ctx.arc(12, 0, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#0a0f22';
  ctx.fill();
  ctx.restore();
}
