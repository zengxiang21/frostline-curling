// Match rules: throw order, end scoring, hammer, steals and extra ends.

import { HOUSE, MATCH, TEAMS } from './config.js';
import { distanceToButton } from './rink.js';

export function createMatch(opts = {}) {
  const match = {
    seed: opts.seed ?? 1,
    mode: opts.mode ?? '1p',
    difficulty: opts.difficulty ?? 'club',
    endsTotal: MATCH.ends,
    endIndex: 0,
    scores: [0, 0],
    endScores: [],
    hammer: opts.hammer ?? 0,
    stonesPerTeam: MATCH.stonesPerTeam,
    throwsTaken: 0,
    turn: 0,
    stones: [],
    nextStoneId: 1,
    phase: 'title',
    summary: null,
    lastShot: null,
    shotsLeft: { 0: MATCH.stonesPerTeam, 1: MATCH.stonesPerTeam },
  };
  match.turn = nextThrower(match);
  return match;
}

export function nextThrower(match) {
  return match.throwsTaken % 2 === 0 ? 1 - match.hammer : match.hammer;
}

export function resetEnd(match) {
  match.stones = [];
  match.throwsTaken = 0;
  match.shotsLeft = { 0: match.stonesPerTeam, 1: match.stonesPerTeam };
  match.turn = nextThrower(match);
  match.summary = null;
  match.lastShot = null;
}

export function stonesInHouse(stones) {
  return stones.filter((st) => st.inPlay && distanceToButton(st) <= HOUSE.radii[0]);
}

/** Count the end: the team with the shot stone scores one for each stone it has closer. */
export function scoreEnd(stones) {
  const inHouse = stonesInHouse(stones)
    .map((st) => ({ team: st.team, d: distanceToButton(st) }))
    .sort((a, b) => a.d - b.d);
  if (inHouse.length === 0) return { team: null, points: 0 };
  const team = inHouse[0].team;
  let points = 0;
  for (const st of inHouse) {
    if (st.team !== team) break;
    points += 1;
  }
  return { team, points };
}

/**
 * Close the end: add the score, move the hammer (the team that scored gives it
 * up; a blank end keeps it), and describe the result for the end screen.
 */
export function finishEnd(match) {
  const result = scoreEnd(match.stones);
  const before = [match.scores[0], match.scores[1]];
  if (result.points > 0) match.scores[result.team] += result.points;
  match.endScores.push([result.team === 0 ? result.points : 0, result.team === 1 ? result.points : 0]);
  const nextHammer = result.points > 0 ? 1 - result.team : match.hammer;
  const tied = match.scores[0] === match.scores[1];
  const lastRegular = match.endIndex + 1 >= match.endsTotal;
  const gameOver = lastRegular && !tied;
  const summary = {
    endNumber: match.endIndex + 1,
    team: result.team,
    points: result.points,
    steal: result.points > 0 && result.team !== match.hammer,
    blank: result.points === 0,
    before,
    after: [match.scores[0], match.scores[1]],
    hammerBefore: match.hammer,
    hammerAfter: nextHammer,
    gameOver,
    tied,
    extra: match.endIndex + 1 > match.endsTotal,
  };
  match.summary = summary;
  match.hammer = nextHammer;
  return summary;
}

export function advanceEnd(match) {
  match.endIndex += 1;
  resetEnd(match);
}

export function winnerOf(match) {
  if (match.scores[0] === match.scores[1]) return null;
  return match.scores[0] > match.scores[1] ? 0 : 1;
}

export function teamName(id) {
  return TEAMS[id].name;
}
