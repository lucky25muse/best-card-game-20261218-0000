// The Moth Queen's brain, and the same scoring reused wherever a duel needs a sensible choice
// (the rival's turn in play, and the autopilot that stages the screenshot scenes). It reads the
// duel state and returns the index of the hand card worth casting, or -1 to stop casting.

import { RULES } from './config.js';

/** How much casting `card` is worth to `side` in the current state. */
export function scoreCard(card, state, sideId) {
  const side = state[sideId];
  const foe = state[sideId === 'player' ? 'rival' : 'player'];
  const missing = RULES.startResolve - side.resolve;
  const foePool = foe.resolve + foe.ward;
  let score = 0.01;

  if (card.kind === 'STRIKE' || card.kind === 'DRAIN') {
    score = card.value * 1.18;
    if (card.value >= foePool) score += 100; // this card ends the duel
    else if (foe.resolve <= 8) score += 1.2;
    if (card.kind === 'DRAIN') score += Math.min(card.heal, missing) * 0.65;
  } else if (card.kind === 'WARD') {
    score = card.value * (side.resolve <= 9 ? 0.9 : 0.5);
  } else if (card.kind === 'MEND') {
    if (missing <= 0) return 0.01;
    score = Math.min(card.value, missing) * (side.resolve <= 9 ? 1.05 : 0.55);
  }
  return score;
}

/** Index of the affordable card that scores highest for `side`, or -1 when nothing is worth casting. */
export function chooseCard(state, sideId) {
  const side = state[sideId];
  let best = -1;
  let bestScore = 0.05;
  for (let i = 0; i < side.hand.length; i += 1) {
    const card = side.hand[i];
    if (card.cost > side.ember) continue;
    const score = scoreCard(card, state, sideId);
    if (score > bestScore + 1e-9) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

export function chooseRivalCard(state) {
  return chooseCard(state, 'rival');
}
