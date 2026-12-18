// Deterministic screenshot scenes behind ?shot=title|table|victory|defeat&seed=N. Each scene is
// played out by the same rules and rival brain the live game uses, so a still frame is a real duel
// position, and the same seed always reproduces the same frame.

import { createDuel, castCard, endPlayerTurn, finishRivalTurn } from './duel.js';
import { chooseCard } from './rival.js';
import { createRandom } from './random.js';

/** Let the Moth Queen play out her whole turn, one greedy cast after another. */
export function playRivalTurn(state) {
  let guard = 0;
  while (state.phase === 'rival' && guard < 24) {
    const index = chooseCard(state, 'rival');
    if (index < 0) {
      finishRivalTurn(state);
      return;
    }
    castCard(state, 'rival', index);
    guard += 1;
  }
  if (state.phase === 'rival') finishRivalTurn(state);
}

/** Let the player cast greedily until nothing is worth casting, then end the turn. */
export function playPlayerTurn(state) {
  let guard = 0;
  while (state.phase === 'player' && guard < 24) {
    const index = chooseCard(state, 'player');
    if (index < 0) break;
    castCard(state, 'player', index);
    guard += 1;
  }
  if (state.phase === 'player') endPlayerTurn(state);
}

/** A reckless player: only ever swings with Strike and Drain cards, never wards or mends. */
export function playPlayerTurnReckless(state) {
  let guard = 0;
  while (state.phase === 'player' && guard < 24) {
    let best = -1;
    let bestValue = 0;
    for (let i = 0; i < state.player.hand.length; i += 1) {
      const card = state.player.hand[i];
      if (card.cost > state.player.ember) continue;
      if (card.kind !== 'STRIKE' && card.kind !== 'DRAIN') continue;
      if (card.value > bestValue) {
        bestValue = card.value;
        best = i;
      }
    }
    if (best < 0) break;
    castCard(state, 'player', best);
    guard += 1;
  }
  if (state.phase === 'player') endPlayerTurn(state);
}

/** A foolhardy player: casts whatever is affordable in hand order, never thinking of defence. */
export function playPlayerTurnFoolhardy(state) {
  let guard = 0;
  while (state.phase === 'player' && guard < 24) {
    let index = -1;
    for (let i = 0; i < state.player.hand.length; i += 1) {
      if (state.player.hand[i].cost <= state.player.ember) {
        index = i;
        break;
      }
    }
    if (index < 0) break;
    castCard(state, 'player', index);
    guard += 1;
  }
  if (state.phase === 'player') endPlayerTurn(state);
}

function attemptDuel(seed) {
  const state = createDuel(createRandom(seed));
  // Finish any rival turn that was started synchronously by the opening deal.
  if (state.phase === 'rival') playRivalTurn(state);
  return state;
}

/** Play a whole duel to its end: 'smart' fights for the player, 'foolhardy' never defends, 'idle' passes. */
function runToResult(seed, wantWinner) {
  let best = null;
  for (let offset = 0; offset < 80; offset += 1) {
    const state = attemptDuel(seed + offset);
    let guard = 0;
    while (state.phase !== 'over' && guard < 400) {
      if (state.phase === 'player') {
        if (wantWinner === 'player') playPlayerTurn(state);
        else if (wantWinner === 'rival') playPlayerTurnFoolhardy(state);
        else {
          endPlayerTurn(state);
          if (state.phase === 'rival') playRivalTurn(state);
        }
      } else if (state.phase === 'rival') {
        playRivalTurn(state);
      }
      guard += 1;
    }
    if (state.phase === 'over' && state.winner === wantWinner) {
      state.floaters = [];
      if (best === null || state.turn < best.state.turn) best = { state, seedUsed: seed + offset };
      if (state.turn <= 12) break; // a crisp duel finished by its cards, not by nightfall
    }
  }
  return best;
}

/** Stage a mid-duel table: start of turn 4, one Strike that lands, the next Strike selected. */
function stageTable(seed) {
  for (let offset = 0; offset < 400; offset += 1) {
    const state = attemptDuel(seed + offset);
    let guard = 0;
    while (state.phase !== 'over' && state.turn < 4 && guard < 120) {
      if (state.phase === 'player') {
        playPlayerTurn(state);
        if (state.phase === 'rival') playRivalTurn(state);
      } else if (state.phase === 'rival') {
        playRivalTurn(state);
      }
      guard += 1;
    }
    if (state.phase !== 'player' || state.turn !== 4) continue;
    if (state.player.resolve < 6 || state.player.resolve > 15) continue;
    if (state.rival.resolve < 6 || state.rival.resolve > 15) continue;
    if (state.player.hand.length < 5 || !state.rival.lastCard) continue;
    // Swing first: an affordable Strike/Drain that beats the rival's Ward and lands.
    let first = -1;
    let firstValue = 0;
    for (let i = 0; i < state.player.hand.length; i += 1) {
      const card = state.player.hand[i];
      if (card.cost > state.player.ember) continue;
      if (card.kind !== 'STRIKE' && card.kind !== 'DRAIN') continue;
      if (card.value <= state.rival.ward) continue;
      if (card.value > firstValue) {
        firstValue = card.value;
        first = i;
      }
    }
    if (first < 0) continue;
    state.floaters = [];
    const played = state.player.hand[first];
    castCard(state, 'player', first);
    if (state.phase === 'over') continue;
    if (state.rival.resolve < 3 || state.player.resolve < 6) continue;
    if (state.player.hand.length < 4) continue;
    const suits = new Set(state.player.hand.map((card) => card.suit));
    if (suits.size < 2) continue;
    const selected = chooseCard(state, 'player');
    if (selected < 0) continue;
    const next = state.player.hand[selected];
    if (next.kind !== 'STRIKE' && next.kind !== 'DRAIN') continue;
    return { state, selected, played, seedUsed: seed + offset };
  }
  return null;
}

/**
 * Build the scene named by ?shot= and return { screen, state, selected }. `title` shows the title
 * screen (state is only there so the background can sit behind it), `table` a live mid-duel, and
 * `victory` / `defeat` the result overlays of duels that really ended that way.
 */
export function stageShot(name, seed) {
  if (name === 'table') {
    const staged = stageTable(seed);
    if (staged) return { screen: 'play', state: staged.state, selected: staged.selected, seedUsed: staged.seedUsed };
    const state = attemptDuel(seed);
    return { screen: 'play', state, selected: state.player.hand.length > 0 ? 0 : -1, seedUsed: seed };
  }
  if (name === 'victory') {
    const done = runToResult(seed, 'player');
    if (done) return { screen: 'over', state: done.state, selected: -1, seedUsed: done.seedUsed };
    const state = attemptDuel(seed);
    return { screen: 'over', state, selected: -1, seedUsed: seed };
  }
  if (name === 'defeat') {
    const done = runToResult(seed, 'rival');
    if (done) return { screen: 'over', state: done.state, selected: -1, seedUsed: done.seedUsed };
    const state = attemptDuel(seed);
    return { screen: 'over', state, selected: -1, seedUsed: seed };
  }
  const state = attemptDuel(seed);
  return { screen: 'title', state, selected: -1, seedUsed: seed };
}
