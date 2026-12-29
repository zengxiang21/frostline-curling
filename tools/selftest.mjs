// Pure-logic self test for Frostline Curling: no browser needed.
//   node tools/selftest.mjs
import { PHYSICS, SHEET, MATCH } from '../game/src/config.js';
import { createMatch, finishEnd, advanceEnd, resetEnd, scoreEnd } from '../game/src/rules.js';
import { deliverStone, stepWorld, allAtRest, cloneStones } from '../game/src/physics.js';
import { planAiShot, evaluateHouse } from '../game/src/ai.js';
import { hogLineS } from '../game/src/rink.js';

function fly(stones, sweeperId = null) {
  let t = 0;
  while (!allAtRest(stones) && t < 25) {
    stepWorld(stones, PHYSICS.dt, sweeperId);
    t += PHYSICS.dt;
  }
  return t;
}

let failures = 0;
function check(name, ok, detail = '') {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
}

// 1. A straight draw at 50% weight with no sweep stops in the house.
{
  const m = createMatch({});
  const st = deliverStone(m, { angle: 0, power: 0.5, curl: 1 });
  const stones = [st];
  fly(stones);
  check('draw at 50% stops in the house', st.inPlay && Math.hypot(st.s, st.l) <= 1.829, `rest s=${st.s.toFixed(2)} l=${st.l.toFixed(2)}`);
}

// 2. Sweeping carries the stone further than not sweeping.
{
  const m = createMatch({});
  const a = deliverStone(m, { angle: 0, power: 0.44, curl: 1 });
  const b = deliverStone(m, { angle: 0, power: 0.44, curl: 1 });
  fly([a], null);
  fly([b], b.id);
  check('sweeping carries further', b.s > a.s + 1.0, `none s=${a.s.toFixed(2)} swept s=${b.s.toFixed(2)}`);
}

// 3. Curl bends the line, and the sign decides which way.
{
  const m = createMatch({});
  const up = deliverStone(m, { angle: 0, power: 0.5, curl: -1 });
  const down = deliverStone(m, { angle: 0, power: 0.5, curl: 1 });
  fly([up]);
  fly([down]);
  check('curl bends up', up.l < -0.4, `l=${up.l.toFixed(2)}`);
  check('curl bends down', down.l > 0.4, `l=${down.l.toFixed(2)}`);
}

// 4. A take-out weight stone knocks a resting stone out of the button area.
{
  // The delivered stone curls toward +l, so the target sits at l = 0.2.
  const target = { id: 1, team: 0, s: 0.0, l: 0.2, vs: 0, vl: 0, curl: 1, inPlay: true, moving: false, swept: false };
  const m2 = createMatch({});
  const hit = deliverStone(m2, { angle: 0, power: 0.9, curl: 1 });
  hit.id = 2;
  const table = [target, hit];
  fly(table);
  const moved = Math.hypot(table[0].s, table[0].l) > 0.4 || !table[0].inPlay;
  check('take-out moves the resting stone', moved, `target at s=${table[0].s.toFixed(2)} l=${table[0].l.toFixed(2)} inPlay=${table[0].inPlay}`);
}

// 5. Hog rule: a stone that dies before the hog line is removed by the caller.
{
  const m = createMatch({});
  const weak = deliverStone(m, { angle: 0, power: 0.05, curl: 1 });
  fly([weak]);
  const hogged = weak.s < hogLineS + SHEET.stoneRadius;
  check('weak stone dies short of the hog line', hogged, `rest s=${weak.s.toFixed(2)} hog=${hogLineS}`);
}

// 6. Scoring: two of A closer than B's closest scores 2 for A.
{
  const stones = [
    { team: 0, s: 0.2, l: 0.0, inPlay: true },
    { team: 0, s: 0.5, l: 0.2, inPlay: true },
    { team: 1, s: 0.9, l: 0.0, inPlay: true },
  ];
  const r = scoreEnd(stones);
  check('scoreEnd counts the two closest stones', r.team === 0 && r.points === 2, JSON.stringify(r));
}

// 7. Hammer moves to the team that did not score; a blank end keeps it.
{
  const m = createMatch({});
  m.hammer = 0;
  m.stones = [
    { team: 0, s: 0.3, l: 0, inPlay: true },
    { team: 1, s: 0.8, l: 0, inPlay: true },
  ];
  const s1 = finishEnd(m);
  check('hammer passes after a score', s1.team === 0 && m.hammer === 1, `hammer=${m.hammer}`);
  m.stones = [];
  const s2 = finishEnd(m);
  check('blank end keeps hammer', s2.blank && m.hammer === 1, `hammer=${m.hammer}`);
}

// 8. A full simulated match: both skips plan with the rink physics.
{
  const m = createMatch({ mode: '2p', difficulty: 'club' });
  resetEnd(m);
  let throws = 0;
  let guard = 0;
  while (guard < 400) {
    guard += 1;
    if (m.stones.length >= 0 && m.throwsTaken >= m.stonesPerTeam * 2) {
      const s = finishEnd(m);
      if (s.gameOver) break;
      advanceEnd(m);
    }
    const plan = planAiShot(m, 'club');
    const st = deliverStone(m, plan);
    m.stones.push(st);
    m.shotsLeft[m.turn] = Math.max(0, m.shotsLeft[m.turn] - 1);
    let t = 0;
    while (!allAtRest(m.stones) && t < 25) {
      const sweeping = plan.sweep === 'late' ? st.s > -4.5 && st.s < 0.9 : plan.sweep === 'all' ? st.s < 1.2 : false;
      stepWorld(m.stones, PHYSICS.dt, sweeping && st.inPlay && st.moving ? st.id : null);
      t += PHYSICS.dt;
    }
    if (st.inPlay && st.s < hogLineS + SHEET.stoneRadius) st.inPlay = false;
    m.throwsTaken += 1;
    throws += 1;
    if (m.throwsTaken >= m.stonesPerTeam * 2) {
      const s = finishEnd(m);
      if (s.gameOver) break;
      advanceEnd(m);
    } else {
      m.turn = m.throwsTaken % 2 === 0 ? 1 - m.hammer : m.hammer;
    }
  }
  check('full AI match completes', guard < 400 && (m.scores[0] !== m.scores[1] || m.endScores.length > MATCH.ends), `ends=${m.endScores.length} score=${m.scores.join('-')} throws=${throws}`);
  check('every end scored at least 0', m.endScores.every((r) => r[0] >= 0 && r[1] >= 0));
  check('scores add up from ends', m.scores[0] === m.endScores.reduce((a, r) => a + r[0], 0) && m.scores[1] === m.endScores.reduce((a, r) => a + r[1], 0), `${m.scores.join('-')}`);
}

// 9. The AI prefers a take-out of an opponent shot stone to a blank.
{
  const m = createMatch({});
  m.turn = 1;
  m.stones = [
    { id: 1, team: 0, s: 0.1, l: 0.0, inPlay: true, moving: false, vs: 0, vl: 0 },
  ];
  const before = evaluateHouse(m.stones, 1);
  const plan = planAiShot(m, 'champion');
  const m2 = createMatch({});
  m2.turn = 1;
  m2.stones = cloneStones(m.stones);
  const st = deliverStone(m2, plan);
  m2.stones.push(st);
  fly(m2.stones);
  const after = evaluateHouse(m2.stones, 1);
  check('AI finds a scoring reply to an opponent stone', after > before + 0.5, `plan gain=${plan.gain.toFixed(2)} before=${before.toFixed(2)} after=${after.toFixed(2)}`);
}

console.log(failures === 0 ? '\nAll self-tests passed.' : `\n${failures} self-test(s) failed.`);
process.exitCode = failures === 0 ? 0 : 1;
