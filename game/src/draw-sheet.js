// Paints the arena: night backdrop, aurora ribbons, the ice sheet with its
// hog line, tee line, back line, hack and the four-ring house.

import { PALETTE, SHEET, HOUSE } from './config.js';
import { toPixel } from './rink.js';

export function drawBackdrop(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, 480);
  g.addColorStop(0, '#07101f');
  g.addColorStop(0.55, '#0b1930');
  g.addColorStop(1, '#050a14');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 480);

  // a quiet field of stars above the rink
  ctx.save();
  for (let i = 0; i < 80; i += 1) {
    const x = (i * 197.3 + 31) % 1280;
    const y = (i * 89.7 + 17) % 480;
    const tw = 0.35 + 0.3 * Math.sin(time * 0.7 + i * 1.3);
    ctx.globalAlpha = tw * 0.55;
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.restore();
  drawAurora(ctx, time);
}

function drawAurora(ctx, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const tints = [
    ['rgba(70,230,190,0.16)', 'rgba(120,220,255,0.10)'],
    ['rgba(120,140,255,0.12)', 'rgba(160,200,255,0.08)'],
    ['rgba(255,150,120,0.07)', 'rgba(255,190,150,0.05)'],
  ];
  for (let band = 0; band < 3; band += 1) {
    const grad = ctx.createLinearGradient(0, 0, 1280, 130);
    grad.addColorStop(0, 'rgba(60,220,190,0)');
    grad.addColorStop(0.32, tints[band][0]);
    grad.addColorStop(0.7, tints[band][1]);
    grad.addColorStop(1, 'rgba(60,220,190,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= 1280; x += 32) {
      const y = 22 + band * 18
        + Math.sin(x * 0.006 + time * 0.35 + band * 1.7) * 14
        + Math.sin(x * 0.013 - time * 0.2 + band) * 6;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(1280, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawBoard(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#243a55');
  g.addColorStop(0.45, '#16283e');
  g.addColorStop(1, '#0c1728');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x + 6, y + 1, w - 12, 1);
}

export function drawSheet(ctx, time) {
  const iceLeft = 0;
  const iceRight = SHEET.iceRightX;
  const top = SHEET.centreY - SHEET.halfWidth * SHEET.pxPerM;
  const bottom = SHEET.centreY + SHEET.halfWidth * SHEET.pxPerM;

  // boards above and below the ice
  drawBoard(ctx, iceLeft, top - 10, iceRight, 10);
  drawBoard(ctx, iceLeft, bottom, iceRight, 10);

  // ice slab
  const ice = ctx.createLinearGradient(0, top, 0, bottom);
  ice.addColorStop(0, '#e6f3fc');
  ice.addColorStop(0.5, '#cfe7f5');
  ice.addColorStop(1, '#b9d9ec');
  ctx.fillStyle = ice;
  ctx.beginPath();
  ctx.roundRect(iceLeft - 12, top, iceRight - iceLeft + 12, bottom - top, [0, 18, 18, 0]);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(iceLeft - 12, top, iceRight - iceLeft + 12, bottom - top, [0, 18, 18, 0]);
  ctx.clip();

  // pebble lines: a fine horizontal texture over the ice
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  for (let y = top + 6; y < bottom; y += 7) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(iceRight, y);
    ctx.stroke();
  }
  // a long sheen across the sheet
  const sheen = ctx.createLinearGradient(0, top, iceRight, bottom);
  sheen.addColorStop(0, 'rgba(255,255,255,0.20)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.10)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = sheen;
  ctx.fillRect(0, top, iceRight, bottom - top);

  // a slow band of reflected aurora sliding over the ice
  const band = ctx.createLinearGradient(0, top, iceRight, top);
  const slide = (time * 26) % (iceRight + 400) - 200;
  band.addColorStop(0, 'rgba(120,230,210,0)');
  band.addColorStop(Math.max(0.01, Math.min(0.99, (slide / iceRight))), 'rgba(120,230,210,0.10)');
  band.addColorStop(1, 'rgba(120,230,210,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, top, iceRight, bottom - top);
  ctx.restore();

  const centreY = SHEET.centreY;

  // centre line
  ctx.strokeStyle = 'rgba(36,72,110,0.32)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, centreY);
  ctx.lineTo(toPixel(SHEET.teeToBack, 0).x, centreY);
  ctx.stroke();

  // tee line
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(toPixel(0, 0).x, top);
  ctx.lineTo(toPixel(0, 0).x, bottom);
  ctx.stroke();

  // back line
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(toPixel(SHEET.teeToBack, 0).x, top);
  ctx.lineTo(toPixel(SHEET.teeToBack, 0).x, bottom);
  ctx.stroke();

  // hog line
  const hogX = toPixel(-SHEET.hogToTee, 0).x;
  ctx.save();
  ctx.shadowColor = 'rgba(232,96,60,0.55)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#e8603c';
  ctx.beginPath();
  ctx.roundRect(hogX - 3, top, 6, bottom - top, 3);
  ctx.fill();
  ctx.restore();

  // the house
  drawHouse(ctx, toPixel(0, 0).x, centreY);

  // hack, behind the release point
  const hackX = toPixel(-SHEET.releaseDist - 0.9, 0).x;
  ctx.fillStyle = '#243447';
  ctx.beginPath();
  ctx.roundRect(hackX - 6, centreY - 26, 12, 20, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(hackX - 6, centreY + 6, 12, 20, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(hackX - 6, centreY - 26, 12, 3);
  ctx.fillRect(hackX - 6, centreY + 6, 12, 3);

  // rink lettering painted on the ice
  ctx.save();
  ctx.fillStyle = 'rgba(30,70,110,0.24)';
  ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('NORTHLIGHT CURLING CLUB', 150, top + 34);
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('Frostline · est. on the bay ice', 150, top + 52);
  ctx.restore();

  // frost on the edges
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(iceLeft - 12, top, iceRight - iceLeft + 12, bottom - top, [0, 18, 18, 0]);
  ctx.stroke();
  ctx.restore();
}

export function drawHouse(ctx, cx, cy) {
  const r = HOUSE.radii.map((m) => m * SHEET.pxPerM);
  ctx.save();
  // 12-foot ring (blue)
  ctx.fillStyle = '#3d7fc4';
  ctx.beginPath();
  ctx.arc(cx, cy, r[0], 0, Math.PI * 2);
  ctx.fill();
  // 8-foot ring (white)
  ctx.fillStyle = '#f2f9ff';
  ctx.beginPath();
  ctx.arc(cx, cy, r[1], 0, Math.PI * 2);
  ctx.fill();
  // 4-foot ring (coral)
  ctx.fillStyle = '#e8603c';
  ctx.beginPath();
  ctx.arc(cx, cy, r[2], 0, Math.PI * 2);
  ctx.fill();
  // button (white)
  ctx.fillStyle = '#fdfefe';
  ctx.beginPath();
  ctx.arc(cx, cy, r[3], 0, Math.PI * 2);
  ctx.fill();

  // ring outlines
  ctx.strokeStyle = 'rgba(20,50,80,0.35)';
  ctx.lineWidth = 1.5;
  for (const rr of r) {
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  // soft sheen over the rings
  const sheen = ctx.createRadialGradient(cx - 30, cy - 30, 10, cx, cy, r[0]);
  sheen.addColorStop(0, 'rgba(255,255,255,0.26)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.04)');
  sheen.addColorStop(1, 'rgba(10,30,50,0.12)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(cx, cy, r[0], 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
