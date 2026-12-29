// Scoreboard, skip's card, bottom control strip, and the title, end, final
// and pause overlays. Everything is drawn in the 1280 x 480 stage space.

import { MATCH, PALETTE, SHEET, TEAMS, VIEW } from './config.js';
import { toPixel } from './rink.js';

function panel(ctx, x, y, w, h, r, fill, stroke) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

function chip(ctx, x, y, r, color, dark) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.32, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function hammerBadge(ctx, x, y, teamId) {
  const team = TEAMS[teamId];
  ctx.save();
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function drawTopBar(ctx, match) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, 60);
  g.addColorStop(0, 'rgba(5,11,22,0.97)');
  g.addColorStop(1, 'rgba(8,18,34,0.86)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, 60);
  ctx.fillStyle = 'rgba(150,200,235,0.16)';
  ctx.fillRect(0, 59, VIEW.width, 1);

  // emblem
  ctx.save();
  ctx.translate(36, 30);
  ctx.strokeStyle = '#7fe3d4';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    ctx.save();
    ctx.rotate((Math.PI / 3) * i);
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#eaf4ff';
  ctx.fill();
  ctx.restore();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eaf4ff';
  ctx.font = '800 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('FROSTLINE', 58, 24);
  ctx.fillStyle = 'rgba(214,232,248,0.60)';
  ctx.font = '600 9px "Segoe UI", Arial, sans-serif';
  ctx.fillText('CURLING  ·  NORTHLIGHT CLUB', 59, 42);

  // scoreboard pill
  panel(ctx, 336, 7, 676, 46, 23, 'rgba(255,255,255,0.055)', 'rgba(160,205,235,0.18)');

  // team 0
  const t0 = TEAMS[0];
  chip(ctx, 364, 30, 8, t0.color, t0.dark);
  ctx.fillStyle = t0.light;
  ctx.font = '800 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(t0.name.toUpperCase(), 380, 24);
  ctx.fillStyle = match.hammer === 0 ? PALETTE.gold : 'rgba(214,232,248,0.45)';
  ctx.font = '700 9px "Segoe UI", Arial, sans-serif';
  ctx.fillText(match.hammer === 0 ? '● HAMMER' : '—', 380, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(match.scores[0]), 632, 31);

  // centre: end + hammer
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 11px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`END ${Math.min(match.endIndex + 1, match.endsTotal)} / ${match.endsTotal}`, 688, 21);
  const hammerTeam = TEAMS[match.hammer];
  hammerBadge(ctx, 640, 40, match.hammer);
  ctx.fillStyle = 'rgba(214,232,248,0.72)';
  ctx.font = '600 9px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`HAMMER ${hammerTeam.short}`, 648, 40);

  // team 1
  const t1 = TEAMS[1];
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(match.scores[1]), 738, 31);
  ctx.fillStyle = t1.light;
  ctx.font = '800 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText(t1.name.toUpperCase(), 792, 24);
  ctx.fillStyle = match.hammer === 1 ? PALETTE.gold : 'rgba(214,232,248,0.45)';
  ctx.font = '700 9px "Segoe UI", Arial, sans-serif';
  ctx.fillText(match.hammer === 1 ? '● HAMMER' : '—', 792, 40);
  chip(ctx, 982, 30, 8, t1.color, t1.dark);

  // right: format and mode
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(214,232,248,0.52)';
  ctx.font = '600 9px "Segoe UI", Arial, sans-serif';
  ctx.fillText('4 STONES A SIDE  ·  8 ENDS', 1034, 20);
  ctx.fillStyle = 'rgba(234,244,255,0.88)';
  ctx.font = '700 11px "Segoe UI", Arial, sans-serif';
  const level = MATCH.aiLevels[match.difficulty]?.label ?? 'Club';
  const modeLabel = match.mode === '2p' ? '2P LOCAL' : `1P vs ${level.toUpperCase()} AI`;
  ctx.fillText(modeLabel, 1034, 37);
  ctx.restore();
}

export function drawSideCard(ctx, match, ui) {
  const x = 1030;
  const y = 72;
  const w = 232;
  const h = 350;
  panel(ctx, x, y, w, h, 16, 'rgba(8,18,33,0.86)', 'rgba(160,205,235,0.18)');

  const team = TEAMS[match.turn];
  const level = MATCH.aiLevels[match.difficulty]?.label ?? 'Club';
  const aiTurn = match.mode === '1p' && match.turn === 1;

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 10px "Segoe UI", Arial, sans-serif';
  ctx.fillText('T H E   H O U S E', x + 16, y + 22);

  chip(ctx, x + 22, y + 46, 6, team.color, team.dark);
  ctx.fillStyle = team.light;
  ctx.font = '800 14px "Segoe UI", Arial, sans-serif';
  ctx.fillText(team.name.toUpperCase(), x + 34, y + 45);
  ctx.fillStyle = 'rgba(214,232,248,0.60)';
  ctx.font = '600 9px "Segoe UI", Arial, sans-serif';
  let status;
  if (ui.slide) status = ui.sweeping ? 'SWEEPING — CARRY IT' : (aiTurn ? 'AI SKIP DELIVERS' : 'ON ITS WAY — SWEEP');
  else if (aiTurn) status = `${level.toUpperCase()} SKIP IS READING THE HOUSE`;
  else status = ui.charging ? 'LOADING WEIGHT…' : 'YOUR DELIVERY — READ THE HOUSE';
  ctx.fillText(status, x + 34, y + 60);

  // divider
  ctx.fillStyle = 'rgba(160,205,235,0.14)';
  ctx.fillRect(x + 16, y + 74, w - 32, 1);

  // weight
  ctx.fillStyle = 'rgba(214,232,248,0.60)';
  ctx.font = '700 9px "Segoe UI", Arial, sans-serif';
  ctx.fillText('WEIGHT', x + 16, y + 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`${Math.round(ui.aim.power * 100)}%`, x + 16, y + 118);
  const barX = x + 16;
  const barY = y + 136;
  const barW = w - 32;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, 10, 5);
  ctx.fill();
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#7fe3d4');
  grad.addColorStop(0.5, '#f2c56b');
  grad.addColorStop(1, '#ff7a4d');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(4, barW * ui.aim.power), 10, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,232,248,0.45)';
  ctx.font = '600 8px "Segoe UI", Arial, sans-serif';
  ctx.fillText('DRAW', barX, barY + 22);
  ctx.textAlign = 'center';
  ctx.fillText('GUARD', barX + barW * 0.5, barY + 22);
  ctx.textAlign = 'right';
  ctx.fillText('TAKEOUT', barX + barW, barY + 22);
  ctx.textAlign = 'left';

  // curl + sweep
  ctx.fillStyle = 'rgba(214,232,248,0.60)';
  ctx.font = '700 9px "Segoe UI", Arial, sans-serif';
  ctx.fillText('CURL', x + 16, y + 190);
  ctx.fillStyle = team.color;
  ctx.font = '800 15px "Segoe UI", Arial, sans-serif';
  ctx.fillText(ui.aim.curl < 0 ? '▲  UP THE SHEET' : '▼  DOWN THE SHEET', x + 16, y + 208);
  ctx.fillStyle = 'rgba(214,232,248,0.60)';
  ctx.font = '700 9px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SWEEP', x + 16, y + 232);
  ctx.fillStyle = ui.sweeping ? PALETTE.gold : 'rgba(234,244,255,0.85)';
  ctx.font = '800 12px "Segoe UI", Arial, sans-serif';
  ctx.fillText(ui.sweeping ? 'SWEEPING!' : 'HOLD SHIFT / SPACE', x + 16, y + 250);

  // divider
  ctx.fillStyle = 'rgba(160,205,235,0.14)';
  ctx.fillRect(x + 16, y + 264, w - 32, 1);

  // end-by-end grid
  ctx.fillStyle = 'rgba(214,232,248,0.60)';
  ctx.font = '700 9px "Segoe UI", Arial, sans-serif';
  ctx.fillText('END BY END', x + 16, y + 280);
  const cols = Math.max(match.endsTotal, match.endScores.length + 1);
  const gridX = x + 40;
  const gridW = w - 40 - 16;
  const colW = Math.min(24, gridW / cols);
  ctx.font = '700 8px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  for (let c = 0; c < cols; c += 1) {
    const cx = gridX + c * colW + colW / 2;
    ctx.fillStyle = c === match.endIndex ? PALETTE.gold : 'rgba(214,232,248,0.45)';
    ctx.fillText(String(c + 1), cx, y + 296);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS[0].light;
  ctx.font = '700 9px "Segoe UI", Arial, sans-serif';
  ctx.fillText('F', x + 16, y + 314);
  ctx.fillStyle = TEAMS[1].light;
  ctx.fillText('O', x + 16, y + 330);
  ctx.textAlign = 'center';
  for (let c = 0; c < cols; c += 1) {
    const cx = gridX + c * colW + colW / 2;
    if (c === match.endIndex) {
      ctx.fillStyle = 'rgba(242,197,107,0.14)';
      ctx.beginPath();
      ctx.roundRect(cx - colW / 2 + 1, y + 302, colW - 2, 36, 3);
      ctx.fill();
    }
    const row = match.endScores[c];
    ctx.fillStyle = TEAMS[0].light;
    ctx.font = '700 10px "Segoe UI", Arial, sans-serif';
    ctx.fillText(row ? String(row[0]) : '·', cx, y + 314);
    ctx.fillStyle = TEAMS[1].light;
    ctx.fillText(row ? String(row[1]) : '·', cx, y + 330);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(214,232,248,0.50)';
  ctx.font = '600 8px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`Hammer: ${TEAMS[match.hammer].name} · last stone`, x + 16, y + 348);
  ctx.restore();
}

export function drawBottomBar(ctx, match, ui) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 424, 0, 480);
  g.addColorStop(0, 'rgba(6,12,24,0.90)');
  g.addColorStop(1, 'rgba(4,9,18,0.98)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 426, VIEW.width, 54);
  ctx.fillStyle = 'rgba(150,200,235,0.14)';
  ctx.fillRect(0, 426, VIEW.width, 1);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(214,232,248,0.62)';
  ctx.font = '600 9.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText('MOUSE / A D — aim   ·   HOLD SPACE or CLICK — weight   ·   Q / E — curl', 18, 444);
  ctx.fillText('SHIFT / SPACE — sweep   ·   ENTER — confirm   ·   P — pause', 18, 462);

  // weight meter
  const mx = 430;
  const my = 442;
  const mw = 290;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, 12, 6);
  ctx.fill();
  const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#7fe3d4');
  grad.addColorStop(0.5, '#f2c56b');
  grad.addColorStop(1, '#ff7a4d');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(mx, my, Math.max(5, mw * ui.aim.power), 12, 6);
  ctx.fill();
  const markerX = mx + mw * ui.aim.power;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(markerX - 5, my - 6);
  ctx.lineTo(markerX + 5, my - 6);
  ctx.lineTo(markerX, my + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(214,232,248,0.50)';
  ctx.font = '600 8px "Segoe UI", Arial, sans-serif';
  ctx.fillText('DRAW', mx, my + 22);
  ctx.textAlign = 'center';
  ctx.fillText('GUARD', mx + mw * 0.5, my + 22);
  ctx.textAlign = 'right';
  ctx.fillText('TAKEOUT', mx + mw, my + 22);
  ctx.textAlign = 'left';

  // sheet map
  panel(ctx, 858, 432, 404, 42, 10, 'rgba(255,255,255,0.045)', 'rgba(160,205,235,0.14)');
  ctx.fillStyle = 'rgba(214,232,248,0.55)';
  ctx.font = '700 8px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SHEET MAP', 868, 440);
  const mapY = 458;
  ctx.fillStyle = 'rgba(207,231,245,0.85)';
  ctx.beginPath();
  ctx.roundRect(880, mapY - 8, 366, 16, 5);
  ctx.fill();
  // hog line + house on the map
  ctx.fillStyle = '#e8603c';
  ctx.fillRect(1228 - 6.4 * 14, mapY - 8, 2, 16);
  ctx.fillStyle = '#3d7fc4';
  ctx.beginPath();
  ctx.arc(1228, mapY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2f9ff';
  ctx.beginPath();
  ctx.arc(1228, mapY, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8603c';
  ctx.beginPath();
  ctx.arc(1228, mapY, 3, 0, Math.PI * 2);
  ctx.fill();
  // stones
  for (const st of match.stones) {
    if (!st.inPlay) continue;
    const sx = Math.max(866, Math.min(1254, 1228 + st.s * 14));
    const sy = mapY + Math.max(-0.55, Math.min(0.55, st.l)) * 14;
    const team = TEAMS[st.team];
    ctx.fillStyle = team.color;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,25,45,0.7)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawTitle(ctx, match, time) {
  ctx.save();
  // left-side vignette for text legibility
  const veil = ctx.createLinearGradient(0, 0, 760, 0);
  veil.addColorStop(0, 'rgba(4,9,18,0.94)');
  veil.addColorStop(0.65, 'rgba(4,9,18,0.72)');
  veil.addColorStop(1, 'rgba(4,9,18,0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, 760, 480);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 72px "Segoe UI", Arial, sans-serif';
  ctx.fillText('FROSTLINE', 72, 152);
  ctx.fillStyle = '#7fe3d4';
  ctx.font = '600 30px "Segoe UI", Arial, sans-serif';
  ctx.fillText('C U R L I N G', 78, 196);
  ctx.fillStyle = 'rgba(234,244,255,0.78)';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('Northlight Curling Club  ·  eight ends  ·  four stones a side', 78, 236);
  ctx.fillStyle = 'rgba(214,232,248,0.62)';
  ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
  ctx.fillText('A top-down game of draw weight, curl and the hammer.', 78, 262);

  const pulse = 0.65 + 0.35 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 16px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO STEP ONTO THE ICE', 78, 316);
  ctx.globalAlpha = 1;

  const level = MATCH.aiLevels[match.difficulty]?.label ?? 'Club';
  ctx.fillStyle = 'rgba(214,232,248,0.66)';
  ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
  ctx.fillText('M — 1P vs AI / 2P local      1 2 3 — Rookie · Club · Champion', 78, 350);
  ctx.fillStyle = '#eaf4ff';
  ctx.font = '700 12px "Segoe UI", Arial, sans-serif';
  const mode = match.mode === '2p' ? '2P LOCAL' : `1P vs ${level.toUpperCase()} AI`;
  ctx.fillText(`MODE: ${mode}   ·   DIFFICULTY: ${level.toUpperCase()}`, 78, 374);

  ctx.fillStyle = 'rgba(214,232,248,0.50)';
  ctx.font = '600 10.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Aim with the mouse or A / D  ·  hold to load weight  ·  Q / E curls  ·  SHIFT sweeps', 78, 412);
  ctx.fillText('The team that scores gives up the hammer; a blank end keeps it.', 78, 430);

  // small crest bottom-right
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(214,232,248,0.35)';
  ctx.font = '600 9px "Segoe UI", Arial, sans-serif';
  ctx.fillText('FROSTLINE CURLING  ·  an original rink', 1260, 466);
  ctx.restore();
}

export function drawEndSummary(ctx, match) {
  const s = match.summary;
  if (!s) return;
  ctx.save();
  ctx.fillStyle = 'rgba(4,9,18,0.55)';
  ctx.fillRect(0, 60, VIEW.width, 366);

  const x = 330;
  const y = 92;
  const w = 620;
  const h = 300;
  panel(ctx, x, y, w, h, 22, 'rgba(8,18,33,0.94)', 'rgba(160,205,235,0.22)');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 12px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`END ${s.endNumber}${s.extra ? ' (EXTRA)' : ''} COMPLETE`, 640, y + 34);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Segoe UI", Arial, sans-serif';
  let headline;
  if (s.blank) headline = 'BLANK END';
  else if (s.steal) headline = `${TEAMS[s.team].name.toUpperCase()} STEAL ${s.points}`;
  else headline = `${TEAMS[s.team].name.toUpperCase()} SCORE ${s.points}`;
  ctx.fillText(headline, 640, y + 84);

  // running score with team chips
  const t0 = TEAMS[0];
  const t1 = TEAMS[1];
  ctx.font = '800 26px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = t0.light;
  ctx.textAlign = 'right';
  ctx.fillText(`${t0.short} ${s.after[0]}`, 610, y + 132);
  ctx.fillStyle = 'rgba(214,232,248,0.5)';
  ctx.textAlign = 'center';
  ctx.fillText('—', 640, y + 132);
  ctx.fillStyle = t1.light;
  ctx.textAlign = 'left';
  ctx.fillText(`${s.after[1]} ${t1.short}`, 670, y + 132);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(214,232,248,0.72)';
  ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`Hammer: ${TEAMS[s.hammerAfter].name} (last stone)`, 640, y + 168);

  const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 260);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 14px "Segoe UI", Arial, sans-serif';
  const next = s.gameOver ? 'PRESS ENTER FOR THE RESULT' : `PRESS ENTER FOR END ${s.endNumber + 1}`;
  ctx.fillText(next, 640, y + 232);
  ctx.globalAlpha = 1;

  ctx.fillStyle = 'rgba(214,232,248,0.50)';
  ctx.font = '600 10px "Segoe UI", Arial, sans-serif';
  ctx.fillText('The shot stone scores one for each of its team’s stones closer than the other team’s closest.', 640, y + 268);
  ctx.restore();
}

export function drawFinal(ctx, match) {
  const w = match.scores[0] > match.scores[1] ? 0 : 1;
  ctx.save();
  ctx.fillStyle = 'rgba(4,9,18,0.62)';
  ctx.fillRect(0, 60, VIEW.width, 366);

  const x = 300;
  const y = 74;
  const width = 680;
  const height = 336;
  panel(ctx, x, y, width, height, 22, 'rgba(8,18,33,0.95)', 'rgba(160,205,235,0.22)');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 12px "Segoe UI", Arial, sans-serif';
  ctx.fillText('GAME COMPLETE', 640, y + 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 38px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`${TEAMS[w].name.toUpperCase()} WIN`, 640, y + 82);
  ctx.fillStyle = TEAMS[w].light;
  ctx.font = '800 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`${TEAMS[0].short} ${match.scores[0]}  —  ${match.scores[1]} ${TEAMS[1].short}`, 640, y + 126);

  // end-by-end table
  const ends = match.endScores.length;
  const cols = Math.min(ends, 12);
  const colW = Math.min(44, 480 / Math.max(1, cols));
  const tableX = 640 - (cols * colW) / 2;
  ctx.font = '700 10px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = 'rgba(214,232,248,0.55)';
  for (let c = 0; c < cols; c += 1) {
    ctx.fillText(String(c + 1), tableX + c * colW + colW / 2, y + 166);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS[0].light;
  ctx.font = '700 11px "Segoe UI", Arial, sans-serif';
  ctx.fillText('FOXES', tableX - 56, y + 190);
  ctx.fillStyle = TEAMS[1].light;
  ctx.fillText('OWLS', tableX - 56, y + 210);
  ctx.textAlign = 'center';
  for (let c = 0; c < cols; c += 1) {
    const row = match.endScores[c];
    ctx.fillStyle = TEAMS[0].light;
    ctx.fillText(row ? String(row[0]) : '·', tableX + c * colW + colW / 2, y + 190);
    ctx.fillStyle = TEAMS[1].light;
    ctx.fillText(row ? String(row[1]) : '·', tableX + c * colW + colW / 2, y + 210);
  }

  const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 260);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 14px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PRESS ENTER FOR A NEW MATCH', 640, y + 292);
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,9,18,0.68)';
  ctx.fillRect(0, 60, VIEW.width, 366);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PAUSED', 640, 230);
  ctx.fillStyle = 'rgba(214,232,248,0.72)';
  ctx.font = '600 14px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Press P to return to the ice', 640, 276);
  ctx.restore();
}

export function drawToast(ctx, text) {
  ctx.save();
  ctx.font = '800 12px "Segoe UI", Arial, sans-serif';
  const w = Math.min(560, ctx.measureText(text).width + 44);
  panel(ctx, 640 - w / 2, 68, w, 32, 16, 'rgba(8,18,33,0.94)', 'rgba(242,197,107,0.45)');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(text, 640, 84);
  ctx.restore();
}
