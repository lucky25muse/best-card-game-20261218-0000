// Pointer and keyboard listeners. The module only normalises browser events into game intents
// (move, press, release, key) and hands them to the callbacks main.js gives it; it knows nothing
// about cards or screens.

const CONFIRM_KEYS = new Set(['Space', 'Enter', 'NumpadEnter']);
const END_KEYS = new Set(['KeyE']);
const MUTE_KEYS = new Set(['KeyM']);
const ESC_KEYS = new Set(['Escape', 'KeyX']);

export function createInput(canvas, handlers) {
  function fieldPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  canvas.addEventListener('pointermove', (event) => {
    if (handlers.move) handlers.move(fieldPoint(event));
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    if (handlers.press) handlers.press(fieldPoint(event));
  });
  canvas.addEventListener('pointerup', (event) => {
    if (handlers.release) handlers.release(fieldPoint(event));
  });
  canvas.addEventListener('pointerleave', () => {
    if (handlers.leave) handlers.leave();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (CONFIRM_KEYS.has(event.code)) {
      event.preventDefault();
      if (handlers.confirm) handlers.confirm();
      return;
    }
    if (END_KEYS.has(event.code)) {
      event.preventDefault();
      if (handlers.endTurn) handlers.endTurn();
      return;
    }
    if (MUTE_KEYS.has(event.code)) {
      event.preventDefault();
      if (handlers.mute) handlers.mute();
      return;
    }
    if (ESC_KEYS.has(event.code)) {
      if (handlers.cancel) handlers.cancel();
      return;
    }
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(event.code);
    if (digit && handlers.number) {
      event.preventDefault();
      handlers.number(Number(digit[1]));
    }
  });

  // A tab hidden mid-duel should not swallow a key-up; nothing is held here, so this only tells
  // main.js to let go of hover highlights.
  window.addEventListener('blur', () => {
    if (handlers.leave) handlers.leave();
  });
}
