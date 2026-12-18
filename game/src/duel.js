// The rules of LANTERNFALL, with no drawing and no browser in it. A duel is two duelists, each with
// a 16-card deck, a hand, a growing Ember pool, Resolve (life) and Ward (shield). The player and
// the Moth Queen take turns: draw one card, refill Ember, cast cards while Ember lasts, end the
// turn. A card resolves the moment it is cast; the duel ends when one duelist's Resolve reaches 0.

import { RULES } from './config.js';
import { makeDeck } from './cards.js';
import { createRandom, shuffle } from './random.js';

export function createSide(id) {
  return { id, resolve: RULES.startResolve, ward: 0, ember: 0, maxEmber: 0, hand: [], deck: [], discard: [], lastCard: null, castCount: 0 };
}

export function createDuel(random) {
  const state = {
    rng: random,
    turn: 1,
    phase: 'player', // 'player' | 'rival' | 'over'
    winner: null,
    player: createSide('player'),
    rival: createSide('rival'),
    log: [],
    floaters: [],
    lastHit: { player: null, rival: null },
    stats: { cardsCast: 0, damageDealt: 0, damageTaken: 0, healed: 0, warded: 0 },
  };
  state.player.deck = shuffle(makeDeck(), random);
  state.rival.deck = shuffle(makeDeck(), random);
  for (let i = 0; i < RULES.handSize; i += 1) {
    drawCard(state, state.player, false);
    drawCard(state, state.rival, false);
  }
  beginPlayerTurn(state);
  return state;
}

export function other(sideId) {
  return sideId === 'player' ? 'rival' : 'player';
}

export function nameOf(sideId) {
  return sideId === 'player' ? 'Lamplighter' : 'Moth Queen';
}

export function addLog(state, text, tone) {
  state.log.push({ text, tone: tone ?? 'plain' });
  if (state.log.length > 24) state.log.shift();
}

export function drawCard(state, side, announce) {
  if (side.hand.length >= RULES.handMax) return null;
  if (side.deck.length === 0) {
    if (side.discard.length === 0) return null;
    side.deck = shuffle(side.discard, state.rng);
    side.discard = [];
    if (announce) addLog(state, `${nameOf(side.id)} shuffles their discard pile back in.`, 'muted');
  }
  const card = side.deck.pop();
  if (!card) return null;
  side.hand.push(card);
  return card;
}

export function emberForTurn(turn) {
  return Math.min(RULES.emberCap, RULES.emberBase + turn);
}

/** From turn 11 the hall turns cold: the active duelist loses 1 more Resolve each turn. */
export const NIGHTFALL_FROM = 11;

function nightfall(state, side) {
  if (state.turn < NIGHTFALL_FROM || state.phase === 'over') return false;
  const loss = state.turn - NIGHTFALL_FROM + 1;
  const dealt = Math.min(side.resolve, loss);
  side.resolve -= dealt;
  if (dealt > 0) pushFloater(state, side.id, `-${dealt} nightfall`, 'hit');
  addLog(state, `Nightfall — ${nameOf(side.id)} loses ${dealt} Resolve.`, 'hurt');
  if (side.id === 'player') state.stats.damageTaken += dealt;
  return checkOver(state);
}

export function beginPlayerTurn(state) {
  state.phase = 'player';
  const player = state.player;
  if (player.ward > 0) {
    addLog(state, `Your Ward (${player.ward}) fades with the dawn.`, 'muted');
    player.ward = 0;
  }
  if (nightfall(state, player)) return;
  player.maxEmber = emberForTurn(state.turn);
  player.ember = player.maxEmber;
  drawCard(state, player, true);
  addLog(state, `Turn ${state.turn} — your move. Ember ${player.ember}.`, 'player');
}

export function endPlayerTurn(state) {
  if (state.phase !== 'player') return;
  addLog(state, 'You end your turn.', 'player');
  beginRivalTurn(state);
}

export function beginRivalTurn(state) {
  state.phase = 'rival';
  const rival = state.rival;
  if (rival.ward > 0) {
    addLog(state, `The Moth Queen's Ward (${rival.ward}) fades.`, 'muted');
    rival.ward = 0;
  }
  if (nightfall(state, rival)) return;
  rival.maxEmber = emberForTurn(state.turn);
  rival.ember = rival.maxEmber;
  drawCard(state, rival, true);
  addLog(state, `The Moth Queen gathers ${rival.ember} Ember.`, 'rival');
}

export function finishRivalTurn(state) {
  if (state.phase !== 'rival') return;
  state.turn += 1;
  beginPlayerTurn(state);
}

export function canCast(state, sideId, handIndex) {
  if (state.phase === 'over') return false;
  if (sideId === 'player' && state.phase !== 'player') return false;
  if (sideId === 'rival' && state.phase !== 'rival') return false;
  const side = state[sideId];
  const card = side.hand[handIndex];
  return !!card && card.cost <= side.ember;
}

function pushFloater(state, side, text, tone) {
  state.floaters.push({ side, text, tone, born: null });
  if (state.floaters.length > 8) state.floaters.shift();
}

function dealDamage(state, sourceId, targetId, amount, cardName) {
  const target = state[targetId];
  const source = state[sourceId];
  const soaked = Math.min(target.ward, amount);
  target.ward -= soaked;
  const dealt = Math.min(target.resolve, amount - soaked);
  target.resolve -= dealt;
  if (sourceId === 'player') state.stats.damageDealt += dealt;
  else state.stats.damageTaken += dealt;
  state.lastHit[targetId] = dealt;
  if (dealt > 0) pushFloater(state, targetId, `-${dealt}`, 'hit');
  if (soaked > 0) pushFloater(state, targetId, `${soaked} soaked`, 'ward');
  addLog(state, `${nameOf(sourceId)}'s ${cardName} strikes ${nameOf(targetId)} for ${dealt}${soaked > 0 ? ` (${soaked} soaked)` : ''}.`, sourceId === 'player' ? 'player' : 'rival');
}

function healSide(state, sideId, amount) {
  const side = state[sideId];
  const healed = Math.min(amount, RULES.startResolve - side.resolve);
  side.resolve += healed;
  state.stats.healed += healed;
  if (healed > 0) pushFloater(state, sideId, `+${healed}`, 'heal');
  return healed;
}

export function castCard(state, sideId, handIndex) {
  if (!canCast(state, sideId, handIndex)) return false;
  const side = state[sideId];
  const foeId = other(sideId);
  const card = side.hand.splice(handIndex, 1)[0];
  side.ember -= card.cost;
  side.lastCard = card;
  side.castCount += 1;
  state.stats.cardsCast += 1;

  if (card.kind === 'STRIKE') {
    addLog(state, `${nameOf(sideId)} casts ${card.name} (${card.cost} Ember).`, sideId);
    dealDamage(state, sideId, foeId, card.value, card.name);
  } else if (card.kind === 'WARD') {
    side.ward += card.value;
    state.stats.warded += card.value;
    pushFloater(state, sideId, `+${card.value} Ward`, 'ward');
    addLog(state, `${nameOf(sideId)} casts ${card.name} and raises ${card.value} Ward.`, sideId);
  } else if (card.kind === 'MEND') {
    addLog(state, `${nameOf(sideId)} casts ${card.name}.`, sideId);
    healSide(state, sideId, card.value);
  } else if (card.kind === 'DRAIN') {
    addLog(state, `${nameOf(sideId)} casts ${card.name} (${card.cost} Ember).`, sideId);
    dealDamage(state, sideId, foeId, card.value, card.name);
    if (card.heal > 0) healSide(state, sideId, card.heal);
  }
  side.discard.push(card);
  checkOver(state);
  return true;
}

export function checkOver(state) {
  if (state.phase === 'over') return true;
  if (state.rival.resolve <= 0) {
    state.phase = 'over';
    state.winner = 'player';
    addLog(state, 'The Moth Queen\'s lantern gutters out — victory!', 'gold');
    return true;
  }
  if (state.player.resolve <= 0) {
    state.phase = 'over';
    state.winner = 'rival';
    addLog(state, 'Your lantern goes dark — defeat.', 'hurt');
    return true;
  }
  return false;
}

export function blockedByWard(state, targetId, amount) {
  return Math.max(0, amount - state[targetId].ward);
}

export { createRandom };
