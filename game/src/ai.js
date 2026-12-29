// The club's skip: simulates candidate deliveries with the rink's own
// physics, scores the resulting house, and picks the shot it likes best.

import { HOUSE, MATCH, PHYSICS, SHEET } from './config.js';
import { cloneStones, stepWorld, allAtRest, speedOf } from './physics.js';
import { hogLineS } from './rink.js';

function makePlanStone(team, plan, id) {
  const p = Math.max(0, Math.min(1, plan.power));
  const speed = PHYSICS.speedMin + p * (PHYSICS.speedMax - PHYSICS.speedMin);
  return {
    id,
    team,
    s: -SHEET.releaseDist,
    l: 0,
    vs: speed * Math.cos(plan.angle),
    vl: speed * Math.sin(plan.angle),
    curl: plan.curl,
    inPlay: true,
    moving: true,
    swept: false,
  };
}

function simulateShot(team, stones, plan, id) {
  const sim = cloneStones(stones);
  const shot = makePlanStone(team, plan, id);
  sim.push(shot);
  const dt = PHYSICS.simDt;
  const maxSteps = Math.ceil(PHYSICS.simMaxSeconds / dt);
  for (let i = 0; i < maxSteps; i += 1) {
    const sweeping = plan.sweep === 'all'
      ? shot.s < 1.2
      : plan.sweep === 'late'
        ? shot.s > -4.5 && shot.s < 0.9
        : false;
    stepWorld(sim, dt, sweeping ? shot.id : null);
    if (allAtRest(sim)) break;
  }
  if (shot.inPlay && shot.s < hogLineS + SHEET.stoneRadius) shot.inPlay = false;
  return sim;
}

/** Value of the house for `team`: own stones score, the shot stone scores extra. */
export function evaluateHouse(stones, team) {
  let value = 0;
  const live = stones.filter((st) => st.inPlay);
  const inHouse = live
    .filter((st) => Math.hypot(st.s, st.l) <= HOUSE.radii[0])
    .sort((a, b) => Math.hypot(a.s, a.l) - Math.hypot(b.s, b.l));
  for (const st of inHouse) {
    const near = 1 - Math.min(1, Math.hypot(st.s, st.l) / HOUSE.radii[0]);
    const weight = 0.6 + 1.2 * near;
    value += st.team === team ? weight : -weight;
  }
  if (inHouse.length > 0) {
    const holder = inHouse[0].team;
    let count = 0;
    for (const st of inHouse) {
      if (st.team !== holder) break;
      count += 1;
    }
    value += (holder === team ? 1 : -1) * (0.9 + 0.25 * count);
  }
  for (const st of live) {
    const d = Math.hypot(st.s, st.l);
    if (d > HOUSE.radii[0] && st.s > -6.0 && st.s < -1.0 && Math.abs(st.l) < 1.6) {
      value += st.team === team ? 0.12 : -0.08;
    }
  }
  return value;
}

/**
 * Search a grid of draws, take-outs, both curl signs and two sweep plans.
 * Returns the chosen delivery plus the gain the skip expects from it.
 */
export function planAiShot(match, difficultyKey = 'club') {
  const level = MATCH.aiLevels[difficultyKey] ?? MATCH.aiLevels.club;
  const team = match.turn;
  const base = evaluateHouse(match.stones, team);
  const angles = [];
  const n = 15;
  for (let i = 0; i < n; i += 1) angles.push(-0.20 + (0.40 * i) / (n - 1));
  const powers = [0.36, 0.42, 0.47, 0.53, 0.60, 0.70, 0.82, 0.94];
  const curls = [-1, 1];
  const sweeps = ['none', 'late'];
  const candidates = [];
  let id = 10000;
  for (const angle of angles) {
    for (const power of powers) {
      for (const curl of curls) {
        for (const sweep of sweeps) {
          const stones = simulateShot(team, match.stones, { angle, power, curl, sweep }, id++);
          const gain = evaluateHouse(stones, team) - base;
          candidates.push({ angle, power, curl, sweep, gain });
        }
      }
    }
  }
  candidates.sort((a, b) => b.gain - a.gain);
  const top = candidates.slice(0, Math.max(1, level.topK));
  let pick = top[0];
  if (top.length > 1 && Math.random() < 0.35) {
    pick = top[1 + Math.floor(Math.random() * (top.length - 1))] ?? top[0];
  }
  const angle = Math.max(-PHYSICS.maxAim, Math.min(PHYSICS.maxAim, pick.angle + (Math.random() * 2 - 1) * level.angleNoise));
  const power = Math.max(0.2, Math.min(1, pick.power + (Math.random() * 2 - 1) * level.powerNoise));
  return { angle, power, curl: pick.curl, sweep: pick.sweep, gain: pick.gain };
}
