// Every tuning number, colour and layout measure of LANTERNFALL in one place. The whole game is
// drawn on a fixed 1280 x 720 stage and scaled to whatever window it opens in, so no rule or
// position below depends on the screen size.

export const STAGE = { width: 1280, height: 720 };

export const RULES = {
  startResolve: 20,
  handSize: 5,
  handMax: 6,
  emberBase: 2, // turn 1 gets emberBase + 1 ember, and one more each turn after
  emberCap: 7,
  rivalThinkSeconds: 0.72,
  rivalFirstThinkSeconds: 0.55,
};

export const HAND = { cardW: 128, cardH: 176, top: 536, gap: 104, minGap: 87, lift: 26, maxSpan: 560 };

export const TABLESLOT = { cardW: 108, cardH: 148, rivalY: 140, playerY: 350 };

export const BUTTONS = {
  cast: { x: 986, y: 248, w: 244, h: 64 },
  end: { x: 986, y: 330, w: 244, h: 64 },
  mute: { x: 1232, y: 18, w: 30, h: 30 },
};

export const PALETTE = {
  nightTop: '#0b1022',
  nightBottom: '#1d1b3a',
  table: '#1a2438',
  tableEdge: '#c9963f',
  tableInner: '#22304a',
  panel: 'rgba(11, 15, 30, 0.78)',
  panelEdge: 'rgba(255, 201, 115, 0.34)',
  cream: '#f6eedb',
  ink: '#2a2338',
  gold: '#ffc069',
  goldBright: '#ffe2a3',
  muted: '#9aa4be',
  dim: '#6e7891',
  ember: '#e8583a',
  tide: '#34b3a4',
  thorn: '#7dbf63',
  gale: '#9a86ee',
  ward: '#7fd3e6',
  hurt: '#ff6b6b',
  heal: '#8fe388',
  panelShadow: 'rgba(0, 0, 0, 0.45)',
};

export const FONT = {
  serif: 'Georgia, "Times New Roman", serif',
  sans: 'system-ui, "Segoe UI", Tahoma, sans-serif',
};

export const BEST_KEY = 'lanternfall.tally';
