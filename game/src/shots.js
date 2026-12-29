// Deterministic scenes behind ?shot=title|aim|match|end. Each one sets the
// match to a curated moment and returns the screen, aim and slide the main
// loop should draw, so screenshots are real renders of the game's own state.

import { PHYSICS, SHEET } from './config.js';
import { createStone, stepWorld } from './physics.js';
import { releaseS, toPixel } from './rink.js';

function restingStone(id, team, s, l) {
  return createStone({ id, team, s, l });
}

function deliveryStone(id, team, plan) {
  const p = Math.max(0, Math.min(1, plan.power));
  const speed = PHYSICS.speedMin + p * (PHYSICS.speedMax - PHYSICS.speedMin);
  return createStone({
    id,
    team,
    s: releaseS,
    l: 0,
    vs: speed * Math.cos(plan.angle),
    vl: speed * Math.sin(plan.angle),
    curl: plan.curl,
  });
}

export function stageShot(name, match) {
  match.mode = '1p';
  match.difficulty = 'club';
  match.stones = [];
  match.nextStoneId = 100;
  match.summary = null;
  match.lastShot = null;
  match.phase = 'aim';
  const aim = { angle: 0, power: 0.45, curl: 1 };

  if (name === 'match' || name === 'slide') {
    match.endIndex = 4;
    match.scores = [3, 2];
    match.endScores = [[1, 0], [0, 1], [1, 0], [1, 1]];
    match.hammer = 1;
    match.throwsTaken = 5;
    match.shotsLeft = { 0: 1, 1: 2 };
    match.turn = 1;
    match.stones = [
      restingStone(1, 0, 0.38, 0.22),
      restingStone(2, 0, 1.15, -0.7),
      restingStone(3, 0, 2.55, 1.2),
      restingStone(4, 1, -0.3, -0.5),
      restingStone(5, 1, 0.95, 0.62),
    ];
    // A real Tide delivery, run forward with the rink physics until it is
    // mid-slide; the trail behind it is the path it actually took.
    const plan = { angle: 0.02, power: 0.50, curl: 1, sweep: 'late' };
    const cur = deliveryStone(6, 1, plan);
    cur.moving = true;
    match.stones.push(cur);
    const trail = [{ ...toPixel(cur.s, cur.l), swept: false }];
    let trailClock = 0;
    let steps = 0;
    while (steps < 3000) {
      steps += 1;
      const sweep = cur.inPlay && cur.moving && cur.s > -4.5 && cur.s < 0.9;
      stepWorld(match.stones, PHYSICS.dt, sweep ? cur.id : null);
      trailClock += PHYSICS.dt;
      if (trailClock >= 0.045) {
        trailClock = 0;
        const p = toPixel(cur.s, cur.l);
        trail.push({ x: p.x, y: p.y, swept: sweep });
      }
      if (!cur.moving) break;
      if (cur.s >= -2.35) break;
    }
    match.shotsLeft[1] = 1;
    const slide = {
      stoneId: cur.id,
      team: 1,
      plan,
      ai: true,
      sweepPlan: 'late',
      trail,
      trailClock: 0,
      tSim: steps * PHYSICS.dt,
    };
    return { screen: 'slide', aim, slide };
  }

  if (name === 'aim') {
    match.endIndex = 5;
    match.scores = [4, 3];
    match.endScores = [[1, 0], [0, 2], [1, 0], [1, 0], [1, 1]];
    match.hammer = 0;
    match.throwsTaken = 3;
    match.shotsLeft = { 0: 3, 1: 2 };
    match.turn = 0;
    match.stones = [
      restingStone(1, 0, 0.28, 0.12),
      restingStone(2, 1, -0.35, 0.65),
      restingStone(3, 1, 1.25, -0.75),
    ];
    return { screen: 'aim', aim: { angle: -0.012, power: 0.47, curl: -1 }, slide: null };
  }

  if (name === 'end') {
    match.endIndex = 5;
    match.scores = [4, 5];
    match.endScores = [[1, 0], [0, 2], [1, 0], [1, 0], [1, 1], [0, 2]];
    match.hammer = 1;
    match.throwsTaken = 8;
    match.shotsLeft = { 0: 0, 1: 0 };
    match.turn = 0;
    match.stones = [
      restingStone(1, 1, 0.25, 0.15),
      restingStone(2, 1, 0.58, -0.22),
      restingStone(3, 0, 0.98, 0.38),
      restingStone(4, 0, 1.32, -0.58),
      restingStone(5, 0, 1.62, 0.82),
      restingStone(6, 1, -0.52, -0.62),
      restingStone(7, 1, 2.2, 1.02),
      restingStone(8, 0, 2.55, -1.2),
    ];
    match.summary = {
      endNumber: 6,
      team: 1,
      points: 2,
      steal: true,
      blank: false,
      before: [4, 3],
      after: [4, 5],
      hammerBefore: 0,
      hammerAfter: 1,
      gameOver: false,
      tied: false,
      extra: false,
    };
    return { screen: 'end', aim, slide: null };
  }

  // title
  match.endIndex = 0;
  match.scores = [0, 0];
  match.endScores = [];
  match.hammer = 0;
  match.throwsTaken = 0;
  match.shotsLeft = { 0: 4, 1: 4 };
  match.turn = 1;
  match.stones = [
    restingStone(1, 0, 0.35, 0.2),
    restingStone(2, 1, -0.25, -0.32),
    restingStone(3, 1, 1.2, 0.62),
    restingStone(4, 0, 1.7, -0.9),
  ];
  return { screen: 'title', aim, slide: null };
}

export const SHOT_NAMES = ['title', 'aim', 'match', 'end'];
export const SHOT_SIZE = { width: 1280, height: 480 };
export const SHEET_HALF_WIDTH = SHEET.halfWidth;
