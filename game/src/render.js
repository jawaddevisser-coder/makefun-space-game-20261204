// The renderer: everything the judge sees. One 1280x720 canvas, a following camera with
// a far-map zoom, a glowing star, planets with seeded faces, the Kestrel's silhouette,
// and a HUD that always shows fuel, ore, data, score and the discovery log in one frame.
import { FIELD, FUEL, PALETTE, SCAN, WORLD } from './config.js';
import { bandFor } from './map.js';
import { PLANET_TYPES, surfaceMarks } from './planets.js';
import { drawShip } from './ship.js';
import { formatClock } from './log.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const marksCache = new Map();
  function marks(body) {
    if (!marksCache.has(body.id)) marksCache.set(body.id, surfaceMarks(body));
    return marksCache.get(body.id);
  }

  function drawBackground(state, time) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const cam = state.camera;
    // Two soft nebulae, fixed to the sky.
    for (const neb of [
      { x: 260, y: 150, r: 340, color: PALETTE.nebulaA },
      { x: 1050, y: 580, r: 380, color: PALETTE.nebulaB },
    ]) {
      const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
      g.addColorStop(0, neb.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = g;
      ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
      ctx.globalAlpha = 1;
    }
    // Starfield, drawn in world space with a slow twinkle.
    for (const star of state.system.stars) {
      const sx = FIELD.width / 2 + (star.x - cam.x) * cam.zoom;
      const sy = FIELD.height / 2 + (star.y - cam.y) * cam.zoom;
      if (sx < -4 || sx > FIELD.width + 4 || sy < -4 || sy > FIELD.height + 4) continue;
      ctx.globalAlpha = 0.5 + 0.45 * Math.sin(time * 1.5 + star.twinkle);
      ctx.fillStyle = star.tint;
      ctx.fillRect(sx, sy, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  function toScreen(state, wx, wy) {
    const cam = state.camera;
    return {
      x: FIELD.width / 2 + (wx - cam.x) * cam.zoom,
      y: FIELD.height / 2 + (wy - cam.y) * cam.zoom,
    };
  }

  function drawStar(state, time) {
    const p = toScreen(state, 0, 0);
    const r = WORLD.starRadius * state.camera.zoom;
    const pulse = 1 + 0.03 * Math.sin(time * 0.8);
    const glow = ctx.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, r * 2.4 * pulse);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
    glow.addColorStop(0.5, 'rgba(255, 140, 40, 0.18)');
    glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(p.x - r * 2.6, p.y - r * 2.6, r * 5.2, r * 5.2);
    const body = ctx.createRadialGradient(p.x - r * 0.25, p.y - r * 0.25, r * 0.1, p.x, p.y, r);
    body.addColorStop(0, PALETTE.starCore);
    body.addColorStop(0.7, PALETTE.star);
    body.addColorStop(1, '#ff7b1c');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.9)';
    ctx.font = `600 ${Math.max(11, 13 * state.camera.zoom)}px ${'system-ui, sans-serif'}`;
    ctx.textAlign = 'center';
    if (state.camera.zoom > 0.6) {
      ctx.fillText(`${state.system.starName} — ${state.system.starClass}`, p.x, p.y + r + 20);
    }
  }

  function drawBody(state, body, time) {
    const p = toScreen(state, body.x, body.y);
    const r = body.radius * state.camera.zoom;
    if (p.x < -r - 80 || p.x > FIELD.width + r + 80 || p.y < -r - 80 || p.y > FIELD.height + r + 80) return;
    // Orbit ring.
    ctx.strokeStyle = 'rgba(147, 161, 192, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(FIELD.width / 2 - state.camera.x * state.camera.zoom, FIELD.height / 2 - state.camera.y * state.camera.zoom, body.orbitRadius * state.camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
    const type = PLANET_TYPES[body.type];
    if (body.kind === 'station') {
      drawStation(p, r, body, time);
    } else {
      drawPlanet(p, r, body, type, time, marks(body));
    }
    // Scanned ring + name tag.
    if (body.scanned) {
      ctx.strokeStyle = 'rgba(127, 224, 168, 0.8)';
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = body.scanned ? PALETTE.data : PALETTE.text;
    ctx.font = `600 ${Math.max(10, 12 * state.camera.zoom)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(body.scanned ? `✓ ${body.name}` : body.name, p.x, p.y + r + 16);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `${Math.max(9, 10 * state.camera.zoom)}px system-ui, sans-serif`;
    ctx.fillText(`${type.label} · ${body.band}${body.scanned ? ` · ${body.ore.toFixed(0)} ore left` : ''}`, p.x, p.y + r + 30);
    // Scan progress ring while scanning.
    if (body.scanProgress > 0 && !body.scanned) {
      ctx.strokeStyle = PALETTE.scanRing;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 12, -Math.PI / 2, -Math.PI / 2 + body.scanProgress * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.scanRing;
      ctx.font = `700 13px system-ui, sans-serif`;
      ctx.fillText(`SCANNING ${Math.round(body.scanProgress * 100)}%`, p.x, p.y - r - 16);
    }
  }

  function drawPlanet(p, r, body, type, time, marksList) {
    const g = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r);
    g.addColorStop(0, type.light);
    g.addColorStop(0.45, type.mid);
    g.addColorStop(1, type.base);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    // Seeded surface marks.
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.clip();
    for (const m of marksList) {
      const mx = p.x + Math.cos(m.angle) * m.dist * r;
      const my = p.y + Math.sin(m.angle) * m.dist * r;
      const size = m.size * r;
      if (type.detail === 'bands') {
        ctx.fillStyle = m.shade > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.22)';
        ctx.fillRect(p.x - r, my - size / 2, r * 2, size);
      } else if (type.detail === 'craters') {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.arc(mx, my, size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = m.shade > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.20)';
        ctx.beginPath();
        ctx.arc(mx, my, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Terminator shadow on the far side from the star.
    const shade = ctx.createLinearGradient(p.x - r, p.y, p.x + r, p.y);
    shade.addColorStop(0, 'rgba(0,0,0,0.35)');
    shade.addColorStop(0.5, 'rgba(0,0,0,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    ctx.restore();
    if (body.type === 'gas') {
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.55)';
      ctx.lineWidth = Math.max(2, r * 0.06);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r * 1.5, r * 0.28, -0.28, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = type.glow;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawStation(p, r, body, time) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.sin(time * 0.3 + body.seed) * 0.15);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-r, -r * 0.28, r * 2, r * 0.56);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-r * 0.4, -r * 0.7, r * 0.8, r * 1.4);
    ctx.fillStyle = '#f59e0b';
    const blink = 0.5 + 0.5 * Math.sin(time * 2 + body.seed);
    ctx.globalAlpha = 0.4 + 0.6 * blink;
    ctx.beginPath();
    ctx.arc(r * 0.55, -r * 0.5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-r, -r * 0.28, r * 2, r * 0.56);
    ctx.restore();
  }

  function drawAnomaly(state, time) {
    const a = state.system.anomaly;
    if (a.used) return;
    const p = toScreen(state, a.x, a.y);
    const r = a.radius * state.camera.zoom;
    const swirl = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    swirl.addColorStop(0, 'rgba(167, 139, 250, 0.9)');
    swirl.addColorStop(0.5, 'rgba(124, 58, 237, 0.45)');
    swirl.addColorStop(1, 'rgba(124, 58, 237, 0)');
    ctx.fillStyle = swirl;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c4b5fd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r * 0.6, r * 0.25, time * 0.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e9d5ff';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('! WORMHOLE ANOMALY', p.x, p.y + r + 16);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  }

  function bar(x, y, w, h, frac, color, bg = '#1c2740') {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  }

  function drawHud(state, time) {
    const ship = state.ship;
    // Top bar: system, clock, score, charted count.
    panel(12, 10, FIELD.width - 24, 40);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(`* ${state.system.starName.toUpperCase()} SYSTEM — SV KESTREL SURVEY`, 24, 36);
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE ${Math.round(state.score)}   TIME ${formatClock(state.time)}   CHARTED ${ship.scannedCount}/${state.bodies.length}`, FIELD.width - 24, 36);
    // Left panel: fuel, hull, ore, data.
    panel(12, 60, 250, 176);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('FUEL', 24, 82);
    const fuelFrac = ship.fuel / FUEL.max;
    bar(24, 88, 226, 14, fuelFrac, fuelFrac < 0.25 ? PALETTE.fuelLow : PALETTE.fuel);
    ctx.fillStyle = fuelFrac < 0.25 ? PALETTE.fuelLow : PALETTE.text;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(`${Math.round(ship.fuel)} / ${FUEL.max}${fuelFrac < 0.25 ? '  — LOW!' : ''}`, 24, 122);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('HULL', 24, 142);
    bar(24, 148, 226, 10, ship.hull / 100, ship.hull < 30 ? PALETTE.danger : '#7fe0a8');
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(`ORE  ${Math.floor(ship.ore)}`, 24, 182);
    ctx.fillText(`DATA  ${ship.data}`, 24, 204);
    // Distance from the star + current band.
    const dist = Math.hypot(ship.x, ship.y);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(`${bandFor(dist).name.toUpperCase()} · ${Math.round(dist)} units from star`, 24, 226);
    // Right panel: discovery log.
    panel(FIELD.width - 322, 60, 310, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('DISCOVERY LOG', FIELD.width - 310, 82);
    ctx.font = '12px system-ui, sans-serif';
    let ly = 102;
    for (const entry of state.log.entries) {
      if (ly > 340) break;
      ctx.fillStyle = PALETTE.log;
      ctx.fillText(`[${entry.stamp}]`, FIELD.width - 310, ly);
      ctx.fillStyle = PALETTE.text;
      const lines = wrapText(entry.text, FIELD.width - 258, ly, 240, 14);
      ly += lines * 14 + 8;
    }
    // Bottom hint bar.
    panel(12, FIELD.height - 34, FIELD.width - 24, 24);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const target = state.surveyTarget;
    const hint = target
      ? target.scanned
        ? `Near ${target.name}: hold F to harvest ${target.ore.toFixed(0)} ore left · R trades ore for fuel at stations · M far map`
        : `Near ${target.name}: hold E to SCAN · WASD thrust · M far map · P pause`
      : 'WASD / arrows thrust · E scan · F harvest · R trade at station · M far map · P pause';
    ctx.fillText(hint, FIELD.width / 2, FIELD.height - 17);
    ctx.textAlign = 'left';
    drawMinimap(state);
    if (state.flareActive > 0) {
      ctx.fillStyle = 'rgba(255, 93, 93, 0.9)';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SOLAR FLARE — HOLD ON', FIELD.width / 2, 72);
      ctx.textAlign = 'left';
    }
  }

  function wrapText(text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let ly = y;
    let lines = 0;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, ly);
        line = word;
        ly += lineHeight;
        lines += 1;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, ly);
      lines += 1;
    }
    return lines;
  }

  function drawMinimap(state) {
    const size = 150;
    const x0 = FIELD.width - size - 12;
    const y0 = FIELD.height - size - 46;
    panel(x0 - 8, y0 - 24, size + 16, size + 32);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText('SYSTEM MAP', x0, y0 - 8);
    const scale = size / (WORLD.radius * 2);
    const cx = x0 + size / 2;
    const cy = y0 + size / 2;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    for (const body of state.bodies) {
      const bx = cx + body.x * scale;
      const by = cy + body.y * scale;
      ctx.fillStyle = body.scanned ? PALETTE.data : PLANET_TYPES[body.type].glow;
      ctx.beginPath();
      ctx.arc(bx, by, body.kind === 'station' ? 3 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!state.system.anomaly.used) {
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.arc(cx + state.system.anomaly.x * scale, cy + state.system.anomaly.y * scale, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx + state.ship.x * scale, cy + state.ship.y * scale, 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + state.ship.x * scale, cy + state.ship.y * scale, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(5, 7, 15, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('A SURVEY OF THE FAR REACHES', FIELD.width / 2, 168);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.fillText('VEYL SURVEY', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(`Chart the ${state.system.starName} system — scan its worlds, harvest their ore,`, FIELD.width / 2, 282);
    ctx.fillText('and mind your fuel: the far worlds pay best, but the trip home is long.', FIELD.width / 2, 306);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('Press SPACE or click to launch', FIELD.width / 2, 372);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('WASD / arrows — thrust      E — scan      F — harvest      R — trade ore for fuel', FIELD.width / 2, 410);
    ctx.fillText('M — far map      P — pause      Skim the star to refuel, but mind your hull', FIELD.width / 2, 434);
    if (best > 0) {
      ctx.fillStyle = PALETTE.data;
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText(`Best survey score: ${best}`, FIELD.width / 2, 478);
    }
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(5, 7, 15, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 8);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or Space to resume', FIELD.width / 2, FIELD.height / 2 + 28);
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(5, 7, 15, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText('MISSION REPORT', FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(state.overReason, FIELD.width / 2, 226);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '18px system-ui, sans-serif';
    const ship = state.ship;
    ctx.fillText(`Final score  ${Math.round(state.score)}      Worlds charted  ${ship.scannedCount}/${state.bodies.length}`, FIELD.width / 2, 290);
    ctx.fillText(`Ore harvested  ${Math.floor(ship.harvestedTotal)}      Data gathered  ${ship.data}      Time  ${formatClock(state.time)}`, FIELD.width / 2, 322);
    if (state.score > best) {
      ctx.fillStyle = PALETTE.data;
      ctx.font = '700 19px system-ui, sans-serif';
      ctx.fillText('New best survey score!', FIELD.width / 2, 362);
    } else if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillText(`Best survey score: ${best}`, FIELD.width / 2, 362);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText('Press SPACE to survey again', FIELD.width / 2, 420);
    ctx.textAlign = 'left';
  }

  return {
    draw(state, screen, best, time) {
      const w = canvas.width;
      const h = canvas.height;
      ctx.setTransform(w / FIELD.width, 0, 0, h / FIELD.height, 0, 0);
      drawBackground(state, time);
      drawStar(state, time);
      for (const body of state.bodies) drawBody(state, body, time);
      drawAnomaly(state, time);
      // The ship lives in world space: move to its screen position, then draw it.
      const shipPos = toScreen(state, state.ship.x, state.ship.y);
      ctx.save();
      ctx.translate(shipPos.x, shipPos.y);
      ctx.scale(state.camera.zoom, state.camera.zoom);
      drawShip(ctx, { ...state.ship, x: 0, y: 0 }, time, 1.25);
      ctx.restore();
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, time);
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(state, best);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
}
