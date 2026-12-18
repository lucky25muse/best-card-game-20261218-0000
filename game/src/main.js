// Boot and the one loop of LANTERNFALL. The canvas is scaled to fit the window; input becomes
// intents (select a card, cast it, end the turn, start a new duel), the duel rules in duel.js
// advance, and render.js paints the current screen: title, table, victory or defeat. Rival turns
// are paced with a short think timer so her cards land one at a time.

import { STAGE, RULES, BEST_KEY, BUTTONS } from './config.js';
import { createRandom } from './random.js';
import { createDuel, castCard, canCast, endPlayerTurn, finishRivalTurn } from './duel.js';
import { chooseCard } from './rival.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawTitle, drawTable, drawResult, handRectsFor } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const context = canvas.getContext('2d');
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number.parseInt(params.get('seed') ?? '', 10);
const shotMode = !!shotName;

const app = {
  screen: 'title',
  state: null,
  tally: { wins: 0, losses: 0 },
  view: { selected: -1, hover: -1, now: 0, audioOn: true },
  rivalTimer: 0,
  frame: { scale: 1, ox: 0, oy: 0, dpr: 1 },
};

// ---- view scaling ---------------------------------------------------------------------------

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const cssW = window.innerWidth;
  const cssH = window.innerHeight;
  canvas.width = Math.max(1, Math.round(cssW * dpr));
  canvas.height = Math.max(1, Math.round(cssH * dpr));
  const scale = Math.min(canvas.width / STAGE.width, canvas.height / STAGE.height);
  app.frame = {
    scale,
    ox: (canvas.width - STAGE.width * scale) / 2,
    oy: (canvas.height - STAGE.height * scale) / 2,
    dpr,
  };
}

function toField(point) {
  const { scale, ox, oy, dpr } = app.frame;
  return { x: (point.x * dpr - ox) / scale, y: (point.y * dpr - oy) / scale };
}

// ---- tally (wins / losses kept in this browser) ----------------------------------------------

function loadTally() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      app.tally = { wins: Number(parsed.wins) || 0, losses: Number(parsed.losses) || 0 };
    }
  } catch {
    app.tally = { wins: 0, losses: 0 };
  }
}

function saveTally() {
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(app.tally));
  } catch {
    // Private windows keep the tally for this visit only.
  }
}

// ---- audio helpers ---------------------------------------------------------------------------

function stampFloaters() {
  const now = performance.now();
  for (const floater of app.state.floaters) {
    if (floater.born == null) floater.born = now;
  }
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function playCastSound(card) {
  audio.cast();
  if (card.kind === 'STRIKE') audio.strike();
  else if (card.kind === 'DRAIN') {
    audio.strike();
    audio.heal();
  } else if (card.kind === 'WARD') audio.ward();
  else if (card.kind === 'MEND') audio.heal();
}

// ---- duel flow -------------------------------------------------------------------------------

function startDuel() {
  const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  app.state = createDuel(createRandom(seed));
  app.screen = 'play';
  app.view.selected = -1;
  app.view.hover = -1;
  app.rivalTimer = 0;
  audio.unlock();
  audio.select();
  announce('Your move. Click a card or press 1 to 6, then Space to cast. Press E to end your turn.');
}

function finishDuel() {
  app.screen = 'over';
  app.view.selected = -1;
  if (app.state.winner === 'player') {
    app.tally.wins += 1;
    audio.win();
    announce('Victory! Press Space or click to duel again.');
  } else {
    app.tally.losses += 1;
    audio.lose();
    announce('Defeat. Press Space or click to duel again.');
  }
  saveTally();
}

function tryCast() {
  const state = app.state;
  if (!state || app.screen !== 'play' || state.phase !== 'player') return;
  const index = app.view.selected;
  if (index < 0 || index >= state.player.hand.length) return;
  if (!canCast(state, 'player', index)) {
    audio.hover();
    return;
  }
  const card = state.player.hand[index];
  castCard(state, 'player', index);
  stampFloaters();
  playCastSound(card);
  app.view.selected = -1;
  app.view.hover = -1;
  if (state.phase === 'over') finishDuel();
  else announce(`Cast ${card.name}. ${state.player.ember} Ember left.`);
}

function selectCard(index) {
  const state = app.state;
  if (!state || app.screen !== 'play' || state.phase !== 'player') return;
  if (index < 0 || index >= state.player.hand.length) return;
  if (app.view.selected === index) {
    tryCast();
    return;
  }
  app.view.selected = index;
  app.view.hover = index;
  audio.select();
  const card = state.player.hand[index];
  announce(`${card.name}, cost ${card.cost}, ${card.text}${card.cost > state.player.ember ? '. Not enough Ember.' : '. Press Space to cast.'}`);
}

function endTurn() {
  const state = app.state;
  if (!state || app.screen !== 'play' || state.phase !== 'player') return;
  app.view.selected = -1;
  app.view.hover = -1;
  audio.endTurn();
  endPlayerTurn(state);
  if (state.phase === 'over') {
    finishDuel();
    return;
  }
  app.rivalTimer = RULES.rivalFirstThinkSeconds;
  announce("The Moth Queen's turn.");
}

function rivalStep() {
  const state = app.state;
  if (!state || state.phase !== 'rival') return;
  const index = chooseCard(state, 'rival');
  if (index < 0) {
    finishRivalTurn(state);
    if (state.phase === 'over') finishDuel();
    else {
      app.rivalTimer = 0;
      announce(`Your move. Turn ${state.turn}, ${state.player.ember} Ember.`);
    }
    return;
  }
  const card = state.rival.hand[index];
  castCard(state, 'rival', index);
  stampFloaters();
  playCastSound(card);
  app.rivalTimer = RULES.rivalThinkSeconds;
  if (state.phase === 'over') finishDuel();
}

// ---- input -----------------------------------------------------------------------------------

function inRect(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

function handlePress(rawPoint) {
  audio.unlock();
  if (app.screen === 'title' || app.screen === 'over') {
    startDuel();
    return;
  }
  if (app.screen !== 'play') return;
  const point = toField(rawPoint);
  if (inRect(point, BUTTONS.mute)) {
    app.view.audioOn = audio.toggle();
    return;
  }
  if (app.state.phase !== 'player') return;
  if (inRect(point, BUTTONS.cast)) {
    tryCast();
    return;
  }
  if (inRect(point, BUTTONS.end)) {
    endTurn();
    return;
  }
  const rects = handRectsFor(app.state, app.view);
  for (let i = rects.length - 1; i >= 0; i -= 1) {
    if (inRect(point, rects[i])) {
      selectCard(i);
      return;
    }
  }
  app.view.selected = -1;
}

function handleMove(rawPoint) {
  if (app.screen !== 'play') return;
  const point = toField(rawPoint);
  const rects = handRectsFor(app.state, app.view);
  let hover = -1;
  for (let i = rects.length - 1; i >= 0; i -= 1) {
    if (inRect(point, rects[i])) {
      hover = i;
      break;
    }
  }
  app.view.hover = hover;
}

// ---- frame loop ------------------------------------------------------------------------------

function paint() {
  const { scale, ox, oy } = app.frame;
  app.view.now = shotMode ? 2400 : performance.now();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = '#070912';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.setTransform(scale, 0, 0, scale, ox, oy);
  if (app.screen === 'title') drawTitle(context, app.view, app.tally);
  else if (app.screen === 'play') drawTable(context, app.state, app.view);
  else drawResult(context, app.state, app.view, app.tally);
  context.setTransform(1, 0, 0, 1, 0, 0);
}

let lastFrame = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000 || 0);
  lastFrame = now;
  if (app.screen === 'play' && app.state && app.state.phase === 'rival') {
    app.rivalTimer -= dt;
    if (app.rivalTimer <= 0) rivalStep();
  }
  paint();
  requestAnimationFrame(frame);
}

function boot() {
  resize();
  window.addEventListener('resize', resize);

  if (shotMode) {
    const scene = stageShot(shotName, Number.isFinite(shotSeed) ? shotSeed : 1);
    app.screen = scene.screen;
    app.state = scene.state;
    app.view.selected = scene.selected;
    app.view.hover = -1;
    app.view.now = 2400;
    paint();
    const info = {
      shot: shotName,
      seedUsed: scene.seedUsed,
      screen: app.screen,
      turn: app.state.turn,
      phase: app.state.phase,
      winner: app.state.winner,
      playerResolve: app.state.player.resolve,
      rivalResolve: app.state.rival.resolve,
      playerWard: app.state.player.ward,
      rivalWard: app.state.rival.ward,
      playerHand: app.state.player.hand.map((card) => `${card.name}(${card.cost})`),
      rivalHand: app.state.rival.hand.length,
      selected: app.view.selected,
      floaters: app.state.floaters.length,
      log: app.state.log.slice(-4).map((entry) => entry.text),
    };
    window.__shotInfo = info;
    window.__shotReady = true;
    return;
  }

  loadTally();
  createInput(canvas, {
    move: handleMove,
    press: handlePress,
    leave: () => {
      app.view.hover = -1;
    },
    confirm: () => {
      audio.unlock();
      if (app.screen === 'title' || app.screen === 'over') startDuel();
      else tryCast();
    },
    endTurn: () => endTurn(),
    mute: () => {
      app.view.audioOn = audio.toggle();
    },
    cancel: () => {
      app.view.selected = -1;
    },
    number: (n) => selectCard(n - 1),
  });
  announce('Lanternfall. Press Space or click to begin.');
  lastFrame = performance.now();
  requestAnimationFrame(frame);
}

boot();
