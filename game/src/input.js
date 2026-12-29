// Keyboard and pointer state for the rink: edge-triggered keys, held keys,
// mouse position in stage coordinates, and mouse button state.

import { VIEW } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const pointer = { x: VIEW.width * 0.5, y: VIEW.height * 0.5, inside: false };
  let mouseDown = false;
  let mousePressed = false;

  function toStage(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * VIEW.width,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * VIEW.height,
    };
  }

  const onKeyDown = (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  };
  const onKeyUp = (event) => {
    held.delete(event.code);
  };
  const onPointerMove = (event) => {
    const p = toStage(event.clientX, event.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
  };
  const onPointerDown = (event) => {
    if (event.button !== 0) return;
    const p = toStage(event.clientX, event.clientY);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
    mouseDown = true;
    mousePressed = true;
  };
  const onPointerUp = (event) => {
    if (event.button === 0) mouseDown = false;
  };
  const onLeave = () => {
    pointer.inside = false;
  };
  const onBlur = () => {
    held.clear();
    mouseDown = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onBlur);

  return {
    pointer,
    isDown(code) {
      return held.has(code);
    },
    wasPressed(code) {
      return pressed.has(code);
    },
    get mouseDown() {
      return mouseDown;
    },
    wasMousePressed() {
      return mousePressed;
    },
    anyConfirm() {
      return pressed.has('Enter') || pressed.has('NumpadEnter') || mousePressed;
    },
    endFrame() {
      pressed.clear();
      mousePressed = false;
    },
    reset() {
      held.clear();
      pressed.clear();
      mouseDown = false;
      mousePressed = false;
    },
  };
}
