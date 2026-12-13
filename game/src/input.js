// input.js — mouse and keyboard, translated into logical 1280×720
// coordinates and a small callback surface main.js wires to the engine.

export function attachInput(canvas, view, handlers) {
  const state = { x: view.w / 2, y: view.h / 2, down: false, space: false };
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * view.w,
      y: (event.clientY - rect.top) / rect.height * view.h,
    };
  }
  canvas.addEventListener('pointermove', (e) => {
    Object.assign(state, toLogical(e));
    handlers.move(state.x, state.y);
  });
  canvas.addEventListener('pointerdown', (e) => {
    Object.assign(state, toLogical(e));
    state.down = true;
    canvas.setPointerCapture(e.pointerId);
    handlers.press(state.x, state.y);
  });
  const release = (e) => {
    if (!state.down) return;
    state.down = false;
    handlers.release(state.x, state.y);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Space') { state.space = true; e.preventDefault(); handlers.press(state.x, state.y, true); }
    else handlers.key(e.key.toLowerCase());
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') { state.space = false; handlers.release(state.x, state.y, true); }
  });
  return state;
}
