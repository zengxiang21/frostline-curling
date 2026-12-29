// Deterministic stone physics: ice friction, curl that bites late,
// sweeping, equal-mass collisions and the out-of-play rule.

import { PHYSICS, SHEET } from './config.js';
import { stoneOutOfPlay } from './rink.js';

export function createStone({ id, team, s, l, vs = 0, vl = 0, curl = 1 }) {
  return {
    id,
    team,
    s,              // metres along the sheet from the tee (negative = toward the hog)
    l,              // metres lateral from the centre line
    vs,
    vl,
    curl,           // +1 curls toward +l, -1 toward -l
    inPlay: true,
    moving: false,
    swept: false,
  };
}

export function speedOf(st) {
  return Math.hypot(st.vs, st.vl);
}

/**
 * Advance one moving stone by dt. Friction always opposes the velocity;
 * curl is a perpendicular acceleration whose sign is the stone's rotation
 * and which bites harder as the stone slows. Sweeping cuts the friction
 * (more distance) and raises the curl (a visibly deeper line).
 */
export function advanceStone(st, dt, sweeping) {
  const speed = speedOf(st);
  if (speed <= 0) return;
  const ux = st.vs / speed;
  const uy = st.vl / speed;
  const decel = PHYSICS.decel * (sweeping ? PHYSICS.sweepDecelFactor : 1);
  const bite = PHYSICS.curlBiteMin + PHYSICS.curlBiteSpan * Math.min(1, speed / 2.6);
  const curlAccel = PHYSICS.curlAccel * bite * (sweeping ? PHYSICS.sweepCurlFactor : 1);
  const dec = decel * dt;
  const cur = curlAccel * st.curl * dt;
  st.vs += -ux * dec - uy * cur;
  st.vl += -uy * dec + ux * cur;
  st.s += st.vs * dt;
  st.l += st.vl * dt;
  if (speedOf(st) < PHYSICS.minSpeed) {
    st.vs = 0;
    st.vl = 0;
    st.moving = false;
  }
}

/**
 * Resolve every overlapping pair of stones with equal-mass impulses.
 * Runs after the motion step so stones never pass through one another.
 */
export function resolveCollisions(stones) {
  const twoR = SHEET.stoneRadius * 2;
  for (let i = 0; i < stones.length; i += 1) {
    const a = stones[i];
    if (!a.inPlay) continue;
    for (let j = i + 1; j < stones.length; j += 1) {
      const b = stones[j];
      if (!b.inPlay) continue;
      let dx = b.s - a.s;
      let dy = b.l - a.l;
      let dist = Math.hypot(dx, dy);
      if (dist >= twoR) continue;
      if (dist < 1e-9) {
        dx = 1e-6;
        dy = 0;
        dist = 1e-6;
      }
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (twoR - dist) / 2;
      a.s -= nx * overlap;
      a.l -= ny * overlap;
      b.s += nx * overlap;
      b.l += ny * overlap;
      const rvx = b.vs - a.vs;
      const rvy = b.vl - a.vl;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        const impulse = (-(1 + PHYSICS.restitution) * vn) / 2;
        a.vs -= impulse * nx;
        a.vl -= impulse * ny;
        b.vs += impulse * nx;
        b.vl += impulse * ny;
        a.moving = speedOf(a) > PHYSICS.minSpeed;
        b.moving = speedOf(b) > PHYSICS.minSpeed;
      }
    }
  }
}

export function sweepOutOfPlay(stones) {
  for (const st of stones) {
    if (st.inPlay && stoneOutOfPlay(st)) {
      st.inPlay = false;
      st.moving = false;
      st.vs = 0;
      st.vl = 0;
    }
  }
}

export function allAtRest(stones) {
  return stones.every((st) => !st.inPlay || (!st.moving && speedOf(st) <= 0));
}

/** One physics step for every stone; sweeperId is the stone being swept, or null. */
export function stepWorld(stones, dt, sweeperId) {
  for (const st of stones) {
    if (!st.inPlay || !st.moving) continue;
    st.swept = sweeperId !== null && st.id === sweeperId && st.moving;
    advanceStone(st, dt, st.swept);
  }
  resolveCollisions(stones);
  sweepOutOfPlay(stones);
}

export function cloneStones(stones) {
  return stones.map((st) => ({ ...st }));
}

/** Build the delivered stone from an aim plan: angle, power 0..1 and curl sign. */
export function deliverStone(match, { angle, power, curl }) {
  const p = Math.max(0, Math.min(1, power));
  const speed = PHYSICS.speedMin + p * (PHYSICS.speedMax - PHYSICS.speedMin);
  const stone = createStone({
    id: match.nextStoneId++,
    team: match.turn,
    s: -11.5,
    l: 0,
    vs: speed * Math.cos(angle),
    vl: speed * Math.sin(angle),
    curl,
  });
  stone.moving = true;
  return stone;
}
