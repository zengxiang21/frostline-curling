// Stones, their frosty trails, broom strokes, the aiming guide and the
// shot-stone marker.

import { PHYSICS, SHEET, TEAMS, HOUSE } from './config.js';
import { toPixel, distanceToButton, releaseS, backLineS } from './rink.js';
import { createStone, advanceStone } from './physics.js';

const STONE_R = SHEET.stoneRadius * SHEET.pxPerM;

export function drawStone(ctx, st, opts = {}) {
  const p = toPixel(st.s, st.l);
  const team = TEAMS[st.team];
  ctx.save();
  // shadow on the ice
  ctx.fillStyle = 'rgba(6,18,34,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2.5, p.y + 3.5, STONE_R * 1.05, STONE_R * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts.glow) {
    ctx.shadowColor = team.color;
    ctx.shadowBlur = 14;
  }
  // granite body with a coloured running surface
  const body = ctx.createRadialGradient(p.x - STONE_R * 0.35, p.y - STONE_R * 0.4, STONE_R * 0.15, p.x, p.y, STONE_R);
  body.addColorStop(0, '#f6fbff');
  body.addColorStop(0.25, team.light);
  body.addColorStop(0.7, team.color);
  body.addColorStop(1, team.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, STONE_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // rim
  ctx.strokeStyle = 'rgba(25,40,60,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(p.x, p.y, STONE_R - 0.8, 0, Math.PI * 2);
  ctx.stroke();

  // running band
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, STONE_R * 0.68, 0, Math.PI * 2);
  ctx.stroke();

  // handle cap
  ctx.fillStyle = team.dark;
  ctx.beginPath();
  ctx.arc(p.x, p.y, STONE_R * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.light;
  ctx.beginPath();
  ctx.arc(p.x - STONE_R * 0.12, p.y - STONE_R * 0.14, STONE_R * 0.16, 0, Math.PI * 2);
  ctx.fill();

  // specular highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(p.x, p.y, STONE_R - 2.4, -2.3, -0.9);
  ctx.stroke();
  ctx.restore();
}

/**
 * The frosty line a delivered stone leaves behind, with paired broom
 * strokes wherever the sweepers worked on it.
 */
export function drawTrail(ctx, trail) {
  if (!trail || trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // base frost line
  for (let i = 1; i < trail.length; i += 1) {
    const a = trail[i - 1];
    const b = trail[i];
    const t = i / trail.length;
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + 0.30 * t})`;
    ctx.lineWidth = 3 + 3 * t;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // broom marks where the stone was swept
  for (let i = 1; i < trail.length; i += 1) {
    const b = trail[i];
    if (!b.swept) continue;
    const a = trail[i - 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const t = i / trail.length;
    ctx.strokeStyle = `rgba(255,255,255,${0.22 + 0.36 * t})`;
    ctx.lineWidth = 1.6;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(b.x + nx * side * 7 - dx * 1.5, b.y + ny * side * 7 - dy * 1.5);
      ctx.lineTo(b.x + nx * side * 14 + dx * 0.5, b.y + ny * side * 14 + dy * 0.5);
      ctx.stroke();
    }
    if (i % 3 === 0) {
      const side = i % 2 === 0 ? 1 : -1;
      ctx.fillStyle = `rgba(255,255,255,${0.55 * t})`;
      ctx.beginPath();
      ctx.arc(b.x + nx * side * 10, b.y + ny * side * 10, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Two brooms flanking a swept stone, pads working the ice. */
export function drawBrooms(ctx, st, time, teamId) {
  const p = toPixel(st.s, st.l);
  const team = TEAMS[teamId];
  ctx.save();
  for (const side of [-1, 1]) {
    const wob = Math.sin(time * 22 + side * 1.6) * 2.4;
    const bx = p.x - 16;
    const by = p.y + side * 15 + wob;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(side * 0.55);
    // handle
    ctx.strokeStyle = '#d9b98a';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(6, 0);
    ctx.stroke();
    // pad
    ctx.fillStyle = team.light;
    ctx.beginPath();
    ctx.roundRect(5, -5, 10, 10, 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.2;
    for (let k = -3; k <= 3; k += 1) {
      ctx.beginPath();
      ctx.moveTo(14, k * 1.2);
      ctx.lineTo(20, k * 1.7);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

/**
 * The aiming guide: a ghost stone flown from the release point with the
 * current angle, weight and curl (no collisions), drawn as a dashed arc
 * with a target ring where it would come to rest.
 */
export function drawAimGuide(ctx, match, aim, time) {
  const team = TEAMS[match.turn];
  const p = Math.max(0, Math.min(1, aim.power));
  const speed = PHYSICS.speedMin + p * (PHYSICS.speedMax - PHYSICS.speedMin);
  const ghost = createStone({
    id: -1,
    team: match.turn,
    s: releaseS,
    l: 0,
    vs: speed * Math.cos(aim.angle),
    vl: speed * Math.sin(aim.angle),
    curl: aim.curl,
  });
  ghost.moving = true;
  const pts = [];
  for (let i = 0; i < 1600 && ghost.moving; i += 1) {
    advanceStone(ghost, 1 / 120, false);
    if (i % 10 === 0) {
      const q = toPixel(ghost.s, ghost.l);
      pts.push(q);
    }
    if (ghost.s > backLineS + 0.3 || Math.abs(ghost.l) > SHEET.halfWidth + 0.3) break;
  }
  const end = toPixel(ghost.s, ghost.l);
  pts.push(end);

  ctx.save();
  // dashed predicted arc
  ctx.strokeStyle = team.color;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 7]);
  ctx.lineDashOffset = -(time * 26) % 14;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.setLineDash([]);

  // target ring where the ghost rests
  const pulse = 0.5 + 0.5 * Math.sin(time * 4);
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(end.x, end.y, 10 + pulse * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(end.x, end.y, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = team.color;
  ctx.fill();

  // power arc at the release point
  const rp = toPixel(releaseS, 0);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(rp.x, rp.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = team.color;
  ctx.beginPath();
  ctx.arc(rp.x, rp.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
  ctx.stroke();

  // curl arrow beside the release point
  const dir = aim.curl < 0 ? -1 : 1;
  const ay = rp.y + dir * 40;
  ctx.strokeStyle = team.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rp.x - 8, ay - dir * 6);
  ctx.lineTo(rp.x, ay + dir * 2);
  ctx.lineTo(rp.x + 8, ay - dir * 6);
  ctx.stroke();
  ctx.restore();
}

/** A pulsing ring and label on the shot stone (the closest stone to the button). */
export function drawShotMarker(ctx, stones, time) {
  const inHouse = stones
    .filter((st) => st.inPlay && distanceToButton(st) <= HOUSE.radii[0])
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (inHouse.length === 0) return;
  const shot = inHouse[0];
  const p = toPixel(shot.s, shot.l);
  const team = TEAMS[shot.team];
  const pulse = 0.5 + 0.5 * Math.sin(time * 3.4);
  ctx.save();
  ctx.strokeStyle = team.color;
  ctx.globalAlpha = 0.55 + 0.35 * pulse;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(p.x, p.y, STONE_R + 5 + pulse * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = team.light;
  ctx.font = '700 9px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHOT', p.x, p.y - STONE_R - 10);
  ctx.restore();
}
