// Frostline Curling — boot, screen flow and the fixed-step loop.
// Screens: title -> aim -> slide -> end -> final (with paused on top).
// ?shot=title|aim|match|end stages a deterministic scene and sets
// window.__shotReady after painting it, for the screenshot tool.

import { PHYSICS, SHEET, TEAMS, VIEW } from './config.js';
import { createInput } from './input.js';
import { createMatch, finishEnd, advanceEnd, resetEnd, nextThrower } from './rules.js';
import { deliverStone, stepWorld, allAtRest } from './physics.js';
import { planAiShot } from './ai.js';
import { toPixel, releaseS, hogLineS } from './rink.js';
import { drawBackdrop, drawSheet } from './draw-sheet.js';
import { drawStone, drawTrail, drawBrooms, drawAimGuide, drawShotMarker } from './draw-stones.js';
import {
  drawTopBar, drawSideCard, drawBottomBar, drawTitle, drawEndSummary,
  drawFinal, drawPaused, drawToast,
} from './draw-hud.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261229;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const match = createMatch({ seed });

let screen = 'title';
let aim = { angle: 0, power: 0, curl: 1 };
let charging = false;
let chargeSource = null;
let slide = null;
let time = 0;
let lastNow = performance.now();
let banner = null;
let aiThinkingUntil = 0;
let pausedFrom = 'aim';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

function isAiTurn() {
  return match.mode === '1p' && match.turn === 1;
}

function pointerAim() {
  const p = input.pointer;
  if (!p.inside) return null;
  const rp = toPixel(releaseS, 0);
  const ds = (p.x - rp.x) / SHEET.pxPerM;
  const dl = (p.y - rp.y) / SHEET.pxPerM;
  if (ds <= 1) return null;
  return clamp(Math.atan2(dl, ds), -PHYSICS.maxAim, PHYSICS.maxAim);
}

function resetMatchState() {
  match.endIndex = 0;
  match.scores = [0, 0];
  match.endScores = [];
  match.hammer = 0;
  match.throwsTaken = 0;
  match.stones = [];
  match.nextStoneId = 1;
  match.summary = null;
  match.lastShot = null;
  resetEnd(match);
}

function beginAim() {
  screen = 'aim';
  match.phase = 'aim';
  aim.power = 0;
  charging = false;
  chargeSource = null;
  aiThinkingUntil = 0;
  slide = null;
}

function startMatch() {
  resetMatchState();
  beginAim();
}

function startDelivery(plan, ai) {
  const stone = deliverStone(match, plan);
  match.stones.push(stone);
  match.shotsLeft[stone.team] = Math.max(0, match.shotsLeft[stone.team] - 1);
  const p = toPixel(stone.s, stone.l);
  slide = {
    stoneId: stone.id,
    team: stone.team,
    plan,
    ai,
    sweepPlan: plan.sweep ?? 'none',
    trail: [{ x: p.x, y: p.y, swept: false }],
    trailClock: 0,
    tSim: 0,
  };
  screen = 'slide';
  match.phase = 'slide';
  charging = false;
  chargeSource = null;
  aim.power = 0;
  aiThinkingUntil = 0;
}

function sweepingNow() {
  if (!slide) return false;
  const stone = match.stones.find((st) => st.id === slide.stoneId);
  if (!stone || !stone.inPlay || !stone.moving) return false;
  if (slide.ai) {
    if (slide.sweepPlan === 'all') return stone.s < 1.2;
    if (slide.sweepPlan === 'late') return stone.s > -4.5 && stone.s < 0.9;
    return false;
  }
  const held = input.isDown('ShiftLeft') || input.isDown('ShiftRight')
    || input.isDown('Space') || input.mouseDown;
  return held && stone.team === match.turn;
}

function endShot() {
  if (!slide) return;
  const stone = match.stones.find((st) => st.id === slide.stoneId);
  if (stone) {
    if (stone.inPlay && stone.s < hogLineS + SHEET.stoneRadius) {
      stone.inPlay = false;
      banner = { text: 'HOGGED — the stone is out of play', until: time + 2.2 };
    } else if (!stone.inPlay) {
      banner = { text: 'OUT OF PLAY', until: time + 1.8 };
    }
  }
  match.throwsTaken += 1;
  match.lastShot = { team: slide.team, plan: slide.plan };
  slide = null;
  if (match.throwsTaken >= match.stonesPerTeam * 2) {
    finishEnd(match);
    match.phase = 'end';
    screen = 'end';
  } else {
    match.turn = nextThrower(match);
    beginAim();
  }
}

function updateAim(dt) {
  if (isAiTurn()) {
    if (!aiThinkingUntil) aiThinkingUntil = time + 0.8;
    if (time >= aiThinkingUntil) {
      const plan = planAiShot(match, match.difficulty);
      startDelivery(plan, true);
    }
    return;
  }

  if (input.wasPressed('KeyQ')) aim.curl = -1;
  if (input.wasPressed('KeyE')) aim.curl = 1;
  const pointerAngle = pointerAim();
  if (pointerAngle !== null) aim.angle = pointerAngle;
  if (input.isDown('KeyA') || input.isDown('ArrowLeft')) aim.angle = clamp(aim.angle - 0.55 * dt, -PHYSICS.maxAim, PHYSICS.maxAim);
  if (input.isDown('KeyD') || input.isDown('ArrowRight')) aim.angle = clamp(aim.angle + 0.55 * dt, -PHYSICS.maxAim, PHYSICS.maxAim);
  if (input.isDown('KeyW') || input.isDown('ArrowUp')) aim.power = clamp(aim.power + 0.5 * dt, 0, 1);
  if (input.isDown('KeyS') || input.isDown('ArrowDown')) aim.power = clamp(aim.power - 0.5 * dt, 0, 1);

  const keyDown = input.isDown('Space');
  const mouseDown = input.mouseDown;
  if (!charging && (keyDown || mouseDown)) {
    charging = true;
    chargeSource = keyDown ? 'key' : 'mouse';
    aim.power = 0;
  }
  if (charging) {
    const stillHeld = chargeSource === 'key' ? keyDown : mouseDown;
    if (stillHeld) {
      aim.power = Math.min(1, aim.power + dt / PHYSICS.chargeSeconds);
    } else {
      charging = false;
      if (aim.power > 0.04) startDelivery({ angle: aim.angle, power: aim.power, curl: aim.curl, sweep: 'none' }, false);
    }
  }
}

function updateSlide(dt) {
  const stone = match.stones.find((st) => st.id === slide.stoneId);
  if (!stone) {
    endShot();
    return;
  }
  let remaining = dt * PHYSICS.timeScale;
  let guard = 0;
  while (remaining > 0 && guard < 500) {
    guard += 1;
    const step = Math.min(PHYSICS.dt, remaining);
    const sweeping = sweepingNow();
    stepWorld(match.stones, step, sweeping ? stone.id : null);
    slide.tSim += step;
    slide.trailClock += step;
    if (slide.trailClock >= 0.05) {
      slide.trailClock = 0;
      if (slide.trail.length < 260) {
        const p = toPixel(stone.s, stone.l);
        slide.trail.push({ x: p.x, y: p.y, swept: sweeping });
      }
    }
    remaining -= step;
    if (allAtRest(match.stones) || slide.tSim > 20) break;
  }
  if (allAtRest(match.stones) || slide.tSim > 20) endShot();
}

function update(dt) {
  if (screen === 'title') {
    if (input.wasPressed('KeyM')) match.mode = match.mode === '1p' ? '2p' : '1p';
    if (input.wasPressed('Digit1')) match.difficulty = 'rookie';
    if (input.wasPressed('Digit2')) match.difficulty = 'club';
    if (input.wasPressed('Digit3')) match.difficulty = 'champion';
    if (input.anyConfirm()) startMatch();
    return;
  }
  if (screen === 'end') {
    if (input.anyConfirm()) {
      if (match.summary?.gameOver) {
        screen = 'final';
        match.phase = 'final';
      } else {
        advanceEnd(match);
        beginAim();
      }
    }
    return;
  }
  if (screen === 'final') {
    if (input.anyConfirm()) {
      resetMatchState();
      screen = 'title';
    }
    return;
  }
  if (screen === 'paused') {
    if (input.wasPressed('KeyP')) screen = pausedFrom;
    return;
  }
  if (input.wasPressed('KeyP')) {
    pausedFrom = screen;
    screen = 'paused';
    return;
  }
  if (screen === 'aim') updateAim(dt);
  else if (screen === 'slide') updateSlide(dt);
}

function draw() {
  resize();
  ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);

  drawBackdrop(ctx, time);
  drawSheet(ctx, time);

  for (const st of match.stones) {
    if (st.inPlay) drawStone(ctx, st, { glow: Boolean(slide && slide.stoneId === st.id && st.moving) });
  }
  if (slide) {
    drawTrail(ctx, slide.trail);
    if (sweepingNow()) {
      const cur = match.stones.find((st) => st.id === slide.stoneId);
      if (cur) drawBrooms(ctx, cur, time, slide.team);
    }
  }
  if (screen !== 'title' && screen !== 'final') drawShotMarker(ctx, match.stones, time);
  if (screen === 'aim' && !isAiTurn()) drawAimGuide(ctx, match, aim, time);

  const ui = {
    aim,
    charging,
    sweeping: sweepingNow(),
    slide,
    aiTurn: isAiTurn(),
  };

  if (screen !== 'title') {
    drawTopBar(ctx, match);
    drawSideCard(ctx, match, ui);
    drawBottomBar(ctx, match, ui);
  }

  if (screen === 'title') drawTitle(ctx, match, time);
  else if (screen === 'end') drawEndSummary(ctx, match);
  else if (screen === 'final') drawFinal(ctx, match);
  else if (screen === 'paused') drawPaused(ctx);

  if (banner && time < banner.until) drawToast(ctx, banner.text);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  time += dt;
  update(dt);
  draw();
  input.endFrame();
}

function runStaged(name) {
  const staged = stageShot(name, match);
  screen = staged.screen;
  aim = staged.aim ?? aim;
  slide = staged.slide ?? null;
  time = 1.4;
  charging = false;
  let painted = 0;
  function paint() {
    draw();
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shotName) runStaged(shotName);
else requestAnimationFrame(frame);
