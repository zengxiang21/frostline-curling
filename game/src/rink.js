// Sheet geometry: metre <-> pixel mapping, the lines that bound play,
// and the house distances used by scoring and the shot marker.

import { SHEET, HOUSE } from './config.js';

export const hogLineS = -SHEET.hogToTee;
export const backLineS = SHEET.teeToBack;
export const releaseS = -SHEET.releaseDist;

export function toPixel(s, l) {
  return {
    x: SHEET.teeX + s * SHEET.pxPerM,
    y: SHEET.centreY + l * SHEET.pxPerM,
  };
}

export function toMetres(x, y) {
  return {
    s: (x - SHEET.teeX) / SHEET.pxPerM,
    l: (y - SHEET.centreY) / SHEET.pxPerM,
  };
}

export function distanceToButton(stone) {
  return Math.hypot(stone.s, stone.l);
}

export function insideHouse(stone) {
  return distanceToButton(stone) <= HOUSE.radii[0];
}

export function stoneOutOfPlay(stone) {
  return Math.abs(stone.l) > SHEET.halfWidth || stone.s > backLineS;
}
