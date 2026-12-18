// All drawing for LANTERNFALL: the lamplit night backdrop, the four suits' emblems, face-up cards
// and card backs, the table with both duelists' panels, hands, played cards, chronicle log and
// buttons, plus the title, victory and defeat screens. One canvas, a fixed 1280 x 720 stage scaled
// to fit the window. Nothing here changes game state; it only paints what duel.js holds.

import { STAGE, HAND, TABLESLOT, BUTTONS, PALETTE, FONT, RULES } from './config.js';
import { SUITS } from './cards.js';

const W = STAGE.width;
const H = STAGE.height;

const TONE_COLORS = {
  plain: PALETTE.muted,
  muted: PALETTE.dim,
  player: PALETTE.goldBright,
  rival: '#f0b6c8',
  gold: PALETTE.gold,
  hurt: PALETTE.hurt,
  heal: PALETTE.heal,
  ward: PALETTE.ward,
};

/** Stable pseudo-random slice for decoration: a tiny integer hash turned into 0..1. */
function hash01(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fillRound(ctx, x, y, w, h, r, fill, stroke, lineWidth) {
  roundRectPath(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth || 1.5;
    ctx.stroke();
  }
}

/** Canvas text with optional tracking (letter spacing), alignment and weight. */
function label(ctx, text, x, y, size, color, opts = {}) {
  const family = opts.serif ? FONT.serif : FONT.sans;
  ctx.font = `${opts.italic ? 'italic ' : ''}${opts.weight || 'normal'} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = opts.align || 'left';
  ctx.textBaseline = opts.baseline || 'alphabetic';
  if (opts.spacing) {
    try {
      ctx.letterSpacing = `${opts.spacing}px`;
    } catch {
      // Letter spacing is a newer canvas feature; plain text is fine without it.
    }
  }
  ctx.fillText(text, x, y);
  if (opts.spacing) {
    try {
      ctx.letterSpacing = '0px';
    } catch {
      // ignore
    }
  }
}

function fitSize(ctx, text, maxWidth, size, opts = {}) {
  const family = opts.serif ? FONT.serif : FONT.sans;
  let current = size;
  for (let i = 0; i < 10; i += 1) {
    ctx.font = `${opts.weight || 'normal'} ${current}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    current -= 0.5;
  }
  return current;
}

function wrapText(ctx, text, maxWidth, size, family, weight) {
  ctx.font = `${weight || 'normal'} ${size}px ${family || FONT.sans}`;
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(candidate).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

// ---------------------------------------------------------------------------------------------
// Suit emblems and portrait medallions

export function drawSuitGlyph(ctx, suitId, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (suitId === 'ember') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.55, -r * 0.35, r * 0.78, r * 0.25, 0, r);
    ctx.bezierCurveTo(-r * 0.78, r * 0.25, -r * 0.55, -r * 0.35, 0, -r);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.05);
    ctx.bezierCurveTo(r * 0.3, r * 0.25, r * 0.24, r * 0.62, 0, r * 0.78);
    ctx.bezierCurveTo(-r * 0.24, r * 0.62, -r * 0.3, r * 0.25, 0, -r * 0.05);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
  } else if (suitId === 'tide') {
    ctx.lineWidth = r * 0.24;
    ctx.beginPath();
    ctx.arc(-r * 0.38, 0, r * 0.55, Math.PI * 0.92, Math.PI * 1.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.38, r * 0.08, r * 0.55, Math.PI * 0.02, Math.PI * 1.05);
    ctx.stroke();
  } else if (suitId === 'thorn') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.8, -r * 0.4, r * 0.72, r * 0.45, 0, r);
    ctx.bezierCurveTo(-r * 0.72, r * 0.45, -r * 0.8, -r * 0.4, 0, -r);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 40, 16, 0.5)';
    ctx.lineWidth = r * 0.14;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.72);
    ctx.lineTo(0, r * 0.78);
    ctx.stroke();
  } else {
    ctx.lineWidth = r * 0.22;
    for (let i = 0; i < 3; i += 1) {
      const radius = r * (1 - i * 0.3);
      const start = -Math.PI * 0.2 + i * 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius, start, start + Math.PI * 1.2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawMedallion(ctx, sideId, cx, cy, r) {
  ctx.save();
  // outer ring
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const bg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  if (sideId === 'player') {
    bg.addColorStop(0, '#31485c');
    bg.addColorStop(1, '#16232f');
  } else {
    bg.addColorStop(0, '#3a2a52');
    bg.addColorStop(1, '#1a1430');
  }
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = sideId === 'player' ? PALETTE.gold : '#c08fd8';
  ctx.stroke();

  if (sideId === 'player') {
    // A paper lantern: handle arc, glowing body, bright flame and a small base.
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.3, r * 0.3, Math.PI, Math.PI * 2);
    ctx.stroke();
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, r * 0.85);
    glow.addColorStop(0, 'rgba(255, 208, 120, 0.55)');
    glow.addColorStop(1, 'rgba(255, 208, 120, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    fillRound(ctx, cx - r * 0.34, cy - r * 0.42, r * 0.68, r * 0.84, r * 0.24, '#ffbf5e', '#c27a25', 2);
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.2);
    ctx.bezierCurveTo(cx + r * 0.16, cy + r * 0.02, cx + r * 0.1, cy + r * 0.24, cx, cy + r * 0.3);
    ctx.bezierCurveTo(cx - r * 0.1, cy + r * 0.24, cx - r * 0.16, cy + r * 0.02, cx, cy - r * 0.2);
    ctx.fillStyle = '#fff4cf';
    ctx.fill();
    ctx.fillStyle = '#8a5a22';
    ctx.fillRect(cx - r * 0.18, cy + r * 0.42, r * 0.36, r * 0.1);
  } else {
    // A crescent moon with two moth wings and a star.
    ctx.beginPath();
    ctx.arc(cx - r * 0.08, cy, r * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = '#f3ddb0';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + r * 0.2, cy - r * 0.08, r * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = '#231a3c';
    ctx.fill();
    ctx.fillStyle = 'rgba(196, 158, 244, 0.75)';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * r * 0.48, cy + r * 0.18, r * 0.3, r * 0.18, dir * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe2a3';
    ctx.beginPath();
    ctx.arc(cx + r * 0.36, cy - r * 0.32, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// Cards

export function drawCardBack(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  roundRectPath(ctx, x, y, w, h, w * 0.1);
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#2a3266');
  grad.addColorStop(0.55, '#1a1f46');
  grad.addColorStop(1, '#2b1c4c');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#c9963f';
  ctx.stroke();
  roundRectPath(ctx, x + w * 0.08, y + h * 0.06, w * 0.84, h * 0.88, w * 0.07);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 201, 115, 0.35)';
  ctx.stroke();
  // Diamond lantern crest
  const cx = x + w / 2;
  const cy = y + h / 2;
  const s = w * 0.2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffc069';
  ctx.globalAlpha = 0.92;
  ctx.fillRect(-s * 0.62, -s * 0.62, s * 1.24, s * 1.24);
  ctx.fillStyle = '#1a1f46';
  ctx.fillRect(-s * 0.36, -s * 0.36, s * 0.72, s * 0.72);
  ctx.fillStyle = '#ffe2a3';
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255, 201, 115, 0.7)';
  for (const [dx, dy] of [[0.2, 0.17], [0.8, 0.17], [0.2, 0.83], [0.8, 0.83]]) {
    ctx.beginPath();
    ctx.arc(x + w * dx, y + h * dy, Math.max(1.4, w * 0.022), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  const alpha = opts.alpha ?? 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (opts.glow) {
    ctx.shadowColor = opts.glow;
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 0;
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
  }
  roundRectPath(ctx, x, y, w, h, w * 0.095);
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#fdf7e8');
  body.addColorStop(1, '#efe2c4');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = Math.max(2, w * 0.024);
  ctx.strokeStyle = suit.color;
  ctx.stroke();
  roundRectPath(ctx, x + w * 0.055, y + h * 0.032, w * 0.89, h * 0.936, w * 0.06);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(42, 35, 56, 0.22)';
  ctx.stroke();

  // Cost gem, top-left
  const gemX = x + w * 0.17;
  const gemY = y + h * 0.13;
  const gemR = w * 0.105;
  ctx.beginPath();
  ctx.arc(gemX, gemY, gemR, 0, Math.PI * 2);
  ctx.fillStyle = suit.color;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = suit.dark;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(gemX - gemR * 0.3, gemY - gemR * 0.34, gemR * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fill();
  ctx.fillStyle = '#fffaf0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${Math.round(h * 0.135)}px ${FONT.sans}`;
  ctx.fillText(String(card.cost), gemX, gemY + h * 0.006);

  // Suit emblem, top-right
  drawSuitGlyph(ctx, card.suit, x + w * 0.8, y + h * 0.13, w * 0.085, suit.dark);

  // Name
  const nameSize = fitSize(ctx, card.name, w * 0.84, Math.round(h * 0.097), { serif: true, weight: 'bold' });
  label(ctx, card.name, x + w / 2, y + h * 0.3, nameSize, PALETTE.ink, { serif: true, weight: 'bold', align: 'center' });

  // Big value
  label(ctx, String(card.value), x + w / 2, y + h * 0.575, Math.round(h * 0.3), suit.dark, { serif: true, weight: 'bold', align: 'center' });

  // Kind ribbon
  const ribbonW = w * 0.66;
  const ribbonH = h * 0.115;
  const ribbonX = x + (w - ribbonW) / 2;
  const ribbonY = y + h * 0.685;
  fillRound(ctx, ribbonX, ribbonY, ribbonW, ribbonH, ribbonH / 2, suit.color, suit.dark, 1.2);
  label(ctx, card.kind, x + w / 2, ribbonY + ribbonH * 0.72, Math.round(h * 0.07), '#fffaf0', { weight: 'bold', align: 'center', spacing: 0.6 });

  // Effect text
  label(ctx, card.text, x + w / 2, y + h * 0.905, Math.round(h * 0.072), '#4d4560', { weight: 'bold', align: 'center' });
  ctx.restore();
}

function drawEmptySlot(ctx, x, y, w, h, text) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, w * 0.09);
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  ctx.fill();
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, text, x + w / 2, y + h / 2, 12, PALETTE.dim, { align: 'center', baseline: 'middle' });
  ctx.restore();
}

// ---------------------------------------------------------------------------------------------
// Backdrop and table

function drawBackdrop(ctx, now) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, PALETTE.nightTop);
  sky.addColorStop(0.6, '#151832');
  sky.addColorStop(1, PALETTE.nightBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Stars
  for (let i = 0; i < 70; i += 1) {
    const sx = hash01(i * 3 + 1) * W;
    const sy = hash01(i * 3 + 2) * H * 0.62;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(now / 1400 + i));
    ctx.fillStyle = `rgba(240, 232, 210, ${(0.12 + hash01(i) * 0.35) * tw})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.8 + hash01(i * 5) * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant floating lanterns
  for (let i = 0; i < 12; i += 1) {
    const bx = 60 + hash01(i * 7 + 11) * (W - 120);
    const by = 80 + hash01(i * 7 + 12) * (H - 200) + Math.sin(now / 1900 + i * 1.7) * 9;
    const radius = 34 + hash01(i * 7 + 13) * 46;
    const glow = ctx.createRadialGradient(bx, by, 2, bx, by, radius);
    glow.addColorStop(0, 'rgba(255, 196, 108, 0.26)');
    glow.addColorStop(0.45, 'rgba(255, 170, 84, 0.1)');
    glow.addColorStop(1, 'rgba(255, 170, 84, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bx, by, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 214, 150, 0.55)';
    ctx.beginPath();
    ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // The table: a great dark oval with a gold rim and a soft pool of lamplight at its middle
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(W / 2, 404, 640, 330, 0, 0, Math.PI * 2);
  const felt = ctx.createRadialGradient(W / 2, 350, 40, W / 2, 404, 640);
  felt.addColorStop(0, '#223255');
  felt.addColorStop(0.55, '#182542');
  felt.addColorStop(1, '#101a2f');
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(201, 150, 63, 0.5)';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(W / 2, 404, 618, 310, 0, 0, Math.PI * 2);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 214, 150, 0.16)';
  ctx.stroke();
  ctx.restore();

  // Vignette
  const vignette = ctx.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 760);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.48)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------------------------------------
// Hand layout shared by drawing and hit-testing

/** The rectangle of every card in a hand of `count`, in hand order (left to right). */
export function handRects(count) {
  if (count <= 0) return [];
  const step = count === 1 ? 0 : Math.min(HAND.gap, (HAND.maxSpan - HAND.cardW) / (count - 1));
  const width = HAND.cardW + (count - 1) * step;
  const x0 = W / 2 - width / 2;
  const rects = [];
  for (let i = 0; i < count; i += 1) {
    rects.push({ x: x0 + i * step, y: HAND.top, w: HAND.cardW, h: HAND.cardH });
  }
  return rects;
}

// ---------------------------------------------------------------------------------------------
// Play screen

function drawSidePanel(ctx, state, sideId) {
  const side = state[sideId];
  const isPlayer = sideId === 'player';
  const px = isPlayer ? 16 : 20;
  const py = isPlayer ? 606 : 14;
  const pw = isPlayer ? 320 : 372;
  const ph = isPlayer ? 100 : 96;
  fillRound(ctx, px, py, pw, ph, 16, PALETTE.panel, PALETTE.panelEdge, 1.5);
  drawMedallion(ctx, sideId, px + 40, py + ph / 2, 29);
  const textX = px + 82;
  label(ctx, isPlayer ? 'THE LAMPLIGHTER' : 'THE MOTH QUEEN', textX, py + 24, 14, isPlayer ? PALETTE.goldBright : '#f0c8dc', { weight: 'bold', spacing: 1.4 });

  // Resolve bar
  const barW = 180;
  const barY = py + 32;
  fillRound(ctx, textX, barY, barW, 13, 6.5, 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.2)', 1);
  const frac = Math.max(0, Math.min(1, side.resolve / RULES.startResolve));
  if (frac > 0) {
    const fillGrad = ctx.createLinearGradient(textX, 0, textX + barW, 0);
    if (isPlayer) {
      fillGrad.addColorStop(0, '#2f9d92');
      fillGrad.addColorStop(1, '#ffc069');
    } else {
      fillGrad.addColorStop(0, '#b3405a');
      fillGrad.addColorStop(1, '#f08f6a');
    }
    fillRound(ctx, textX, barY, Math.max(13, barW * frac), 13, 6.5, fillGrad, null, 0);
  }
  // Resolve number
  label(ctx, String(side.resolve), textX, py + 78, 28, PALETTE.cream, { weight: 'bold', serif: true });
  label(ctx, `/ ${RULES.startResolve} Resolve`, textX + 36, py + 76, 12, PALETTE.muted, { weight: 'bold', spacing: 0.4 });

  // Ward pill
  const wardX = px + pw - 84;
  const wardY = py + 12;
  const hasWard = side.ward > 0;
  fillRound(ctx, wardX, wardY, 72, 28, 14, hasWard ? 'rgba(127, 211, 230, 0.2)' : 'rgba(255,255,255,0.06)', hasWard ? PALETTE.ward : 'rgba(255,255,255,0.16)', 1.3);
  // tiny shield
  ctx.save();
  ctx.fillStyle = hasWard ? PALETTE.ward : PALETTE.dim;
  ctx.beginPath();
  ctx.moveTo(wardX + 16, wardY + 7);
  ctx.lineTo(wardX + 24, wardY + 10);
  ctx.lineTo(wardX + 24, wardY + 17);
  ctx.quadraticCurveTo(wardX + 24, wardY + 23, wardX + 16, wardY + 25);
  ctx.quadraticCurveTo(wardX + 8, wardY + 23, wardX + 8, wardY + 17);
  ctx.lineTo(wardX + 8, wardY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  label(ctx, `Ward ${side.ward}`, wardX + 29, wardY + 19, 12, hasWard ? PALETTE.ward : PALETTE.dim, { weight: 'bold' });
}

function drawRivalHand(ctx, state) {
  const hand = state.rival.hand;
  const n = hand.length;
  if (n === 0) return;
  const bw = 74;
  const bh = 104;
  const step = 42;
  const width = bw + (n - 1) * step;
  const x0 = 700 - width / 2;
  for (let i = 0; i < n; i += 1) drawCardBack(ctx, x0 + i * step, 14, bw, bh);
  label(ctx, `RIVAL'S HAND · ${n}`, 852, 66, 12, PALETTE.muted, { weight: 'bold', spacing: 1.1 });
}

function drawPlayedCard(ctx, state, sideId) {
  const isPlayer = sideId === 'player';
  const card = state[sideId].lastCard;
  const x = W / 2 - TABLESLOT.cardW / 2;
  const y = isPlayer ? TABLESLOT.playerY : TABLESLOT.rivalY;
  const slotText = isPlayer ? 'your last card' : 'no card yet';
  label(ctx, isPlayer ? 'YOU PLAYED' : "MOTH QUEEN'S LAST CARD", W / 2, y - 9, 11, PALETTE.muted, { align: 'center', weight: 'bold', spacing: 1.6 });
  if (card) {
    drawCard(ctx, card, x, y, TABLESLOT.cardW, TABLESLOT.cardH);
  } else {
    drawEmptySlot(ctx, x, y, TABLESLOT.cardW, TABLESLOT.cardH, slotText);
  }
}

function drawChronicle(ctx, state) {
  const x = 26;
  const y = 132;
  const w = 292;
  const h = 366;
  fillRound(ctx, x, y, w, h, 16, PALETTE.panel, PALETTE.panelEdge, 1.5);
  label(ctx, 'THE CHRONICLE', x + 18, y + 28, 12, PALETTE.gold, { weight: 'bold', spacing: 2 });
  ctx.fillStyle = 'rgba(255, 201, 115, 0.25)';
  ctx.fillRect(x + 18, y + 38, w - 36, 1);

  const size = 12.5;
  const lineH = 17.5;
  const maxLines = Math.floor((h - 58) / lineH);
  const lines = [];
  const entries = state.log.slice(-10);
  for (const entry of entries) {
    const wrapped = wrapText(ctx, entry.text, w - 52, size, FONT.sans, 'normal');
    wrapped.forEach((text, index) => {
      lines.push({ text, tone: entry.tone, first: index === 0 });
    });
  }
  const visible = lines.slice(-maxLines);
  visible.forEach((line, index) => {
    const ly = y + 60 + index * lineH;
    if (line.first) {
      ctx.fillStyle = TONE_COLORS[line.tone] || PALETTE.muted;
      ctx.beginPath();
      ctx.arc(x + 22, ly - 4, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    label(ctx, line.text, x + 32, ly, size, line.first ? PALETTE.cream : PALETTE.muted);
  });
}

function drawPlayerHud(ctx, state, view) {
  const x = 944;
  const y = 606;
  const w = 320;
  const h = 100;
  fillRound(ctx, x, y, w, h, 16, PALETTE.panel, PALETTE.panelEdge, 1.5);
  const player = state.player;
  label(ctx, 'EMBER', x + 18, y + 28, 11, PALETTE.gold, { weight: 'bold', spacing: 2 });
  label(ctx, `${player.ember} / ${player.maxEmber}`, x + 78, y + 30, 18, PALETTE.cream, { weight: 'bold', serif: true });
  const pips = RULES.emberCap;
  const pipStart = x + 152;
  for (let i = 0; i < pips; i += 1) {
    const cx = pipStart + i * 21;
    const cy = y + 23;
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    if (i < player.ember) {
      const g = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 9);
      g.addColorStop(0, '#fff0c0');
      g.addColorStop(0.6, '#ffbf5e');
      g.addColorStop(1, '#d97a2a');
      ctx.fillStyle = g;
      ctx.fill();
    } else if (i < player.maxEmber) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(255,190,110,0.45)';
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fill();
    }
  }
  label(ctx, `Deck ${player.deck.length} · Discard ${player.discard.length}`, x + 18, y + 56, 12, PALETTE.muted, { weight: 'bold' });
  label(ctx, 'Click card · Space cast · 1–6 pick · E end turn', x + 18, y + 78, 11.5, PALETTE.dim);
}

function drawButtons(ctx, state, view) {
  const playerTurn = state.phase === 'player';
  const selectedCard = view.selected >= 0 ? state.player.hand[view.selected] : null;
  const canCast = playerTurn && selectedCard && selectedCard.cost <= state.player.ember;

  // Turn plaque
  fillRound(ctx, 972, 136, 272, 80, 16, PALETTE.panel, PALETTE.panelEdge, 1.5);
  if (state.phase === 'over') {
    label(ctx, 'DUEL OVER', 1108, 170, 22, PALETTE.gold, { align: 'center', weight: 'bold', serif: true, spacing: 1.5 });
    label(ctx, 'The lanterns have spoken.', 1108, 196, 12, PALETTE.muted, { align: 'center' });
  } else if (playerTurn) {
    label(ctx, `YOUR MOVE · TURN ${state.turn}`, 1108, 170, 20, PALETTE.goldBright, { align: 'center', weight: 'bold', serif: true, spacing: 0.8 });
    label(ctx, selectedCard ? `${selectedCard.name} — ${selectedCard.cost} Ember` : 'Pick a card from your hand.', 1108, 196, 12, PALETTE.muted, { align: 'center' });
  } else {
    label(ctx, `MOTH QUEEN · TURN ${state.turn}`, 1108, 170, 20, '#f0c8dc', { align: 'center', weight: 'bold', serif: true, spacing: 0.8 });
    label(ctx, 'She is choosing her card…', 1108, 196, 12, PALETTE.muted, { align: 'center' });
  }

  // Cast button
  const cast = BUTTONS.cast;
  const castActive = !!canCast;
  let castFill = 'rgba(255,255,255,0.06)';
  let castEdge = 'rgba(255,255,255,0.18)';
  let castText = PALETTE.dim;
  if (castActive) {
    const g = ctx.createLinearGradient(cast.x, cast.y, cast.x, cast.y + cast.h);
    g.addColorStop(0, '#ffd98f');
    g.addColorStop(1, '#e39b3c');
    castFill = g;
    castEdge = '#fff0c9';
    castText = '#2a1c0c';
  }
  ctx.save();
  if (castActive) {
    ctx.shadowColor = 'rgba(255, 192, 105, 0.55)';
    ctx.shadowBlur = 18;
  }
  fillRound(ctx, cast.x, cast.y, cast.w, cast.h, 16, castFill, castEdge, 2);
  ctx.restore();
  label(ctx, castActive ? `CAST CARD · ${selectedCard.cost} EMBER` : 'CAST CARD', cast.x + cast.w / 2, cast.y + 34, 18, castText, { align: 'center', weight: 'bold', spacing: 1 });
  label(ctx, 'select a card, then Space', cast.x + cast.w / 2, cast.y + 52, 11.5, castActive ? 'rgba(42,28,12,0.72)' : PALETTE.dim, { align: 'center' });

  // End turn button
  const end = BUTTONS.end;
  const endActive = playerTurn;
  fillRound(ctx, end.x, end.y, end.w, end.h, 16, endActive ? 'rgba(52, 179, 164, 0.22)' : 'rgba(255,255,255,0.05)', endActive ? PALETTE.tide : 'rgba(255,255,255,0.16)', 2);
  label(ctx, 'END TURN', end.x + end.w / 2 - 12, end.y + 34, 18, endActive ? PALETTE.cream : PALETTE.dim, { align: 'center', weight: 'bold', spacing: 1.4 });
  label(ctx, 'E', end.x + end.w / 2 + 68, end.y + 34, 16, endActive ? PALETTE.gold : PALETTE.dim, { align: 'center', weight: 'bold' });
  label(ctx, 'hand the Moth Queen her move', end.x + end.w / 2, end.y + 52, 11.5, PALETTE.dim, { align: 'center' });
}

export function handRectsFor(state, view) {
  const n = state.player.hand.length;
  const rects = handRects(n);
  return rects.map((rect, i) => {
    let y = rect.y;
    if (i === view.selected) y -= HAND.lift;
    else if (i === view.hover) y -= 10;
    return { ...rect, y, baseY: rect.y };
  });
}

function drawHand(ctx, state, view) {
  const rects = handRectsFor(state, view);
  const n = rects.length;
  const order = [];
  for (let i = 0; i < n; i += 1) if (i !== view.selected && i !== view.hover) order.push(i);
  if (view.hover >= 0 && view.hover !== view.selected && view.hover < n) order.push(view.hover);
  if (view.selected >= 0 && view.selected < n) order.push(view.selected);

  const playerTurn = state.phase === 'player';
  for (const i of order) {
    const rect = rects[i];
    const card = state.player.hand[i];
    const affordable = playerTurn && card.cost <= state.player.ember;
    if (i === view.selected) {
      drawCard(ctx, card, rect.x, rect.y, rect.w, rect.h, { glow: '#ffd98f' });
      fillRound(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 16, null, PALETTE.goldBright, 3);
    } else {
      drawCard(ctx, card, rect.x, rect.y, rect.w, rect.h, { alpha: affordable || !playerTurn ? 1 : 0.62 });
    }
  }
}

function drawFloaters(ctx, state, now) {
  if (!state.floaters || state.floaters.length === 0) return;
  let countPlayer = 0;
  let countRival = 0;
  for (const floater of state.floaters) {
    const sideId = floater.side;
    const age = floater.born == null || floater.born < 0 ? 0.22 : Math.max(0, (now - floater.born) / 1250);
    if (age > 1) continue;
    const isPlayer = sideId === 'player';
    const baseX = isPlayer ? 196 + countPlayer * 58 : 236 + countRival * 62;
    const baseY = isPlayer ? 590 : 126;
    const x = baseX;
    const y = baseY - age * 18;
    const alpha = 1 - age * 0.75;
    const color = floater.tone === 'hit' ? PALETTE.hurt : floater.tone === 'heal' ? PALETTE.heal : PALETTE.ward;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `bold 22px ${FONT.sans}`;
    ctx.textAlign = 'left';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(8, 10, 22, 0.85)';
    ctx.strokeText(floater.text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(floater.text, x, y);
    ctx.restore();
    if (isPlayer) countPlayer += 1;
    else countRival += 1;
  }
}

/** Paint the duel table: everything of the play screen, without the title or result overlays. */
export function drawTable(ctx, state, view) {
  drawBackdrop(ctx, view.now);
  drawRivalHand(ctx, state);
  drawSidePanel(ctx, state, 'rival');
  drawSidePanel(ctx, state, 'player');
  drawChronicle(ctx, state);
  drawPlayedCard(ctx, state, 'rival');
  drawPlayedCard(ctx, state, 'player');

  // Turn divider pill between the two played cards
  const pillW = 236;
  const pillX = W / 2 - pillW / 2;
  const pillY = 296;
  fillRound(ctx, pillX, pillY, pillW, 28, 14, 'rgba(10, 14, 28, 0.9)', 'rgba(255, 201, 115, 0.45)', 1.4);
  let pillText = `YOUR TURN · TURN ${state.turn}`;
  if (state.phase === 'rival') pillText = "MOTH QUEEN'S TURN";
  else if (state.phase === 'over') pillText = state.winner === 'player' ? 'VICTORY' : 'DEFEAT';
  label(ctx, pillText, W / 2, pillY + 19, 13, state.phase === 'rival' ? '#f0c8dc' : PALETTE.goldBright, { align: 'center', weight: 'bold', spacing: 1.6 });

  drawFloaters(ctx, state, view.now);
  drawHand(ctx, state, view);
  drawButtons(ctx, state, view);
  drawPlayerHud(ctx, state, view);
  drawMuteButton(ctx, view);
}

function drawMuteButton(ctx, view) {
  const b = BUTTONS.mute;
  fillRound(ctx, b.x, b.y, b.w, b.h, 8, 'rgba(11, 15, 30, 0.7)', 'rgba(255, 201, 115, 0.3)', 1.2);
  const on = view.audioOn !== false;
  label(ctx, on ? '♪' : '×', b.x + b.w / 2, b.y + 21, 16, on ? PALETTE.gold : PALETTE.dim, { align: 'center', weight: 'bold' });
}

// ---------------------------------------------------------------------------------------------
// Title screen

function drawHangingLantern(ctx, x, topY, size, swing, colorA, colorB) {
  ctx.save();
  ctx.translate(x, topY);
  ctx.rotate(swing);
  ctx.strokeStyle = 'rgba(255, 220, 160, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 26);
  ctx.stroke();
  // glow
  const glow = ctx.createRadialGradient(0, 26 + size, 4, 0, 26 + size, size * 2.6);
  glow.addColorStop(0, 'rgba(255, 196, 108, 0.4)');
  glow.addColorStop(1, 'rgba(255, 196, 108, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 26 + size, size * 2.6, 0, Math.PI * 2);
  ctx.fill();
  // cap
  ctx.fillStyle = '#7a4c19';
  ctx.fillRect(-size * 0.34, 22, size * 0.68, size * 0.16);
  // body
  roundRectPath(ctx, -size * 0.7, 24 + size * 0.12, size * 1.4, size * 1.55, size * 0.42);
  const body = ctx.createLinearGradient(-size * 0.7, 0, size * 0.7, 0);
  body.addColorStop(0, colorA);
  body.addColorStop(0.5, colorB);
  body.addColorStop(1, colorA);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 70, 20, 0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // ribs
  ctx.strokeStyle = 'rgba(140, 80, 20, 0.35)';
  ctx.lineWidth = 1.2;
  for (const dx of [-0.35, 0, 0.35]) {
    ctx.beginPath();
    ctx.moveTo(dx * size, 24 + size * 0.16);
    ctx.quadraticCurveTo(dx * size * 1.35, 24 + size * 0.9, dx * size, 24 + size * 1.62);
    ctx.stroke();
  }
  // bottom cap + tassel
  ctx.fillStyle = '#7a4c19';
  ctx.fillRect(-size * 0.28, 24 + size * 1.66, size * 0.56, size * 0.13);
  ctx.strokeStyle = '#d9a24c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 24 + size * 1.8);
  ctx.lineTo(0, 24 + size * 2.25);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 24 + size * 2.32, size * 0.1, 0, Math.PI * 2);
  ctx.fillStyle = '#d9a24c';
  ctx.fill();
  ctx.restore();
}

export function drawTitle(ctx, view, tally) {
  drawBackdrop(ctx, view.now);
  // dim the table a little so the logo reads cleanly
  ctx.fillStyle = 'rgba(7, 9, 20, 0.45)';
  ctx.fillRect(0, 0, W, H);

  const t = view.now / 1000;
  drawHangingLantern(ctx, 120, 0, 26, Math.sin(t * 0.8) * 0.04, '#e8834a', '#ffc878');
  drawHangingLantern(ctx, 300, 0, 18, Math.sin(t * 0.7 + 1) * 0.05, '#d86a3a', '#ffb765');
  drawHangingLantern(ctx, 980, 0, 20, Math.sin(t * 0.75 + 2) * 0.05, '#e8834a', '#ffc878');
  drawHangingLantern(ctx, 1160, 0, 27, Math.sin(t * 0.85 + 3) * 0.04, '#d86a3a', '#ffb765');

  label(ctx, 'AN ORIGINAL CARD DUEL', W / 2, 92, 15, PALETTE.gold, { align: 'center', weight: 'bold', spacing: 4.5 });

  // Title with gradient fill and glow
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `bold 108px ${FONT.serif}`;
  try {
    ctx.letterSpacing = '7px';
  } catch {
    // ignore
  }
  const titleGrad = ctx.createLinearGradient(0, 118, 0, 236);
  titleGrad.addColorStop(0, '#fff4cc');
  titleGrad.addColorStop(0.45, '#ffc46b');
  titleGrad.addColorStop(1, '#d97e2c');
  ctx.shadowColor = 'rgba(255, 170, 70, 0.55)';
  ctx.shadowBlur = 34;
  ctx.fillStyle = titleGrad;
  ctx.fillText('LANTERNFALL', W / 2, 222);
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.55)';
  ctx.strokeText('LANTERNFALL', W / 2, 222);
  ctx.restore();

  label(ctx, 'A Duel of Ember & Moth', W / 2, 268, 29, PALETTE.cream, { align: 'center', italic: true, serif: true });

  // Ornament divider
  ctx.strokeStyle = 'rgba(255, 201, 115, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 220, 298);
  ctx.lineTo(W / 2 - 22, 298);
  ctx.moveTo(W / 2 + 22, 298);
  ctx.lineTo(W / 2 + 220, 298);
  ctx.stroke();
  ctx.save();
  ctx.translate(W / 2, 298);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(-7, -7, 14, 14);
  ctx.restore();

  // Four suits
  const suitOrder = ['ember', 'tide', 'thorn', 'gale'];
  suitOrder.forEach((id, i) => {
    const cx = W / 2 + (i - 1.5) * 150;
    const cy = 356;
    const suit = SUITS[id];
    ctx.beginPath();
    ctx.arc(cx, cy, 25, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(11, 15, 30, 0.75)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = suit.color;
    ctx.stroke();
    drawSuitGlyph(ctx, id, cx, cy, 14, suit.color);
    label(ctx, suit.name, cx, cy + 46, 14, PALETTE.muted, { align: 'center', weight: 'bold', spacing: 1.4 });
  });

  // How to duel panel
  const panelW = 700;
  const panelX = W / 2 - panelW / 2;
  const panelY = 414;
  fillRound(ctx, panelX, panelY, panelW, 164, 18, 'rgba(10, 14, 28, 0.82)', PALETTE.panelEdge, 1.5);
  label(ctx, 'HOW TO DUEL', W / 2, panelY + 28, 12, PALETTE.gold, { align: 'center', weight: 'bold', spacing: 2.6 });
  const lines = [
    'Spend Ember each turn to cast cards from your hand.',
    'Ember strikes, Tide wards, Thorn drains, Gale mends. Ward fades when your turn begins.',
    'Break the Moth Queen\'s 20 Resolve before she breaks yours.',
    'From turn 11 the night turns cold: every turn costs 1 more Resolve.',
  ];
  lines.forEach((line, i) => {
    label(ctx, line, W / 2, panelY + 62 + i * 25, 15.5, PALETTE.cream, { align: 'center' });
  });

  // Prompt and tally
  const pulse = 0.72 + 0.28 * Math.sin(t * 3.2);
  ctx.save();
  ctx.globalAlpha = 0.65 + 0.35 * pulse;
  label(ctx, 'Press Space or click to begin', W / 2, 622, 27, PALETTE.goldBright, { align: 'center', weight: 'bold', serif: true, spacing: 0.8 });
  ctx.restore();
  const wins = tally && tally.wins ? tally.wins : 0;
  const losses = tally && tally.losses ? tally.losses : 0;
  label(ctx, `The Lamplighter's tally — ${wins} wins · ${losses} losses`, W / 2, 654, 14, PALETTE.muted, { align: 'center' });

  label(ctx, 'Lanternfall — keyboard & mouse · Space begin / cast · 1–6 pick · E end turn · M mute', W / 2, 694, 12, PALETTE.dim, { align: 'center' });

  drawMuteButton(ctx, view);
}

// ---------------------------------------------------------------------------------------------
// Victory / defeat overlay

export function drawResult(ctx, state, view, tally) {
  drawTable(ctx, state, view);
  ctx.fillStyle = 'rgba(6, 8, 18, 0.66)';
  ctx.fillRect(0, 0, W, H);

  const won = state.winner === 'player';
  const panelW = 660;
  const panelH = 452;
  const px = W / 2 - panelW / 2;
  const py = 134;
  ctx.save();
  ctx.shadowColor = won ? 'rgba(255, 192, 105, 0.35)' : 'rgba(120, 150, 220, 0.3)';
  ctx.shadowBlur = 40;
  fillRound(ctx, px, py, panelW, panelH, 26, 'rgba(13, 17, 34, 0.96)', won ? 'rgba(255, 201, 115, 0.65)' : 'rgba(160, 185, 235, 0.55)', 2.5);
  ctx.restore();

  // Heading
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `bold 92px ${FONT.serif}`;
  try {
    ctx.letterSpacing = '8px';
  } catch {
    // ignore
  }
  const grad = ctx.createLinearGradient(0, py + 60, 0, py + 160);
  if (won) {
    grad.addColorStop(0, '#fff2c4');
    grad.addColorStop(0.5, '#ffc069');
    grad.addColorStop(1, '#d97e2c');
    ctx.shadowColor = 'rgba(255, 180, 80, 0.55)';
  } else {
    grad.addColorStop(0, '#e8eefc');
    grad.addColorStop(0.5, '#9fb3dd');
    grad.addColorStop(1, '#5b6f9e');
    ctx.shadowColor = 'rgba(110, 140, 210, 0.45)';
  }
  ctx.shadowBlur = 26;
  ctx.fillStyle = grad;
  ctx.fillText(won ? 'VICTORY' : 'DEFEAT', W / 2, py + 132);
  ctx.restore();

  label(ctx, won ? "The Moth Queen's lantern gutters out." : 'Your lantern goes dark in the lamplit hall.', W / 2, py + 178, 20, PALETTE.cream, { align: 'center', italic: true, serif: true });

  // Ornament
  ctx.strokeStyle = won ? 'rgba(255, 201, 115, 0.45)' : 'rgba(160, 185, 235, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 200, py + 204);
  ctx.lineTo(W / 2 + 200, py + 204);
  ctx.stroke();

  // Stats
  const cards = state.stats.cardsCast;
  const stats = [
    ['TURNS', String(state.turn)],
    ['CARDS CAST', String(cards)],
    ['DAMAGE DEALT', String(state.stats.damageDealt)],
    ['RESOLVE LEFT', String(won ? state.player.resolve : state.rival.resolve)],
  ];
  stats.forEach(([name, value], i) => {
    const cx = px + panelW * (0.14 + i * 0.24);
    label(ctx, name, cx, py + 244, 11, PALETTE.muted, { align: 'center', weight: 'bold', spacing: 1.6 });
    label(ctx, value, cx, py + 288, 36, won ? PALETTE.goldBright : '#cfdcf7', { align: 'center', weight: 'bold', serif: true });
  });

  label(ctx, won ? "The lamplighter's round is won." : 'The Moth Queen keeps the night — for now.', W / 2, py + 338, 15, PALETTE.muted, { align: 'center', italic: true, serif: true });

  const pulse = 0.75 + 0.25 * Math.sin(view.now / 320);
  ctx.save();
  ctx.globalAlpha = 0.7 + 0.3 * pulse;
  label(ctx, 'Press Space or click to duel again', W / 2, py + 390, 23, won ? PALETTE.goldBright : '#c9d8f5', { align: 'center', weight: 'bold', serif: true });
  ctx.restore();

  const wins = tally && tally.wins ? tally.wins : 0;
  const losses = tally && tally.losses ? tally.losses : 0;
  label(ctx, `The Lamplighter's tally — ${wins} wins · ${losses} losses`, W / 2, py + 424, 13, PALETTE.dim, { align: 'center' });

  drawMuteButton(ctx, view);
}

export const STAGE_SIZE = { width: W, height: H };
