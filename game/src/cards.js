// The four suits of the Lantern Court and the twelve cards in every duelist's deck. Each card
// carries its own cost (Ember), suit, value (the big number), a kind and the rule text printed on
// its face, so the renderer and the rules read from the same table.
//
// Kinds:
//   STRIKE - deal `value` damage to the rival's Resolve (their Ward soaks it first).
//   WARD   - add `value` Ward to yourself; Ward soaks incoming damage before Resolve.
//   MEND   - restore up to `value` Resolve (never above the starting total).
//   DRAIN  - deal `value` damage and restore `effect.heal` Resolve.

export const SUITS = {
  ember: { id: 'ember', name: 'Ember', color: '#e8583a', dark: '#a93a24', glow: '#ffb08a' },
  tide: { id: 'tide', name: 'Tide', color: '#2cae9f', dark: '#1b7268', glow: '#9be8de' },
  thorn: { id: 'thorn', name: 'Thorn', color: '#74b857', dark: '#4a7d36', glow: '#c4eda9' },
  gale: { id: 'gale', name: 'Gale', color: '#9380e8', dark: '#5f4fae', glow: '#cfc3ff' },
};

export const CARD_POOL = [
  { id: 'spark-kit', name: 'Spark Kit', suit: 'ember', cost: 1, value: 2, kind: 'STRIKE', text: 'Deal 2.' },
  { id: 'cinder-lance', name: 'Cinder Lance', suit: 'ember', cost: 2, value: 4, kind: 'STRIKE', text: 'Deal 4.' },
  { id: 'pyre-crown', name: 'Pyre Crown', suit: 'ember', cost: 4, value: 7, kind: 'STRIKE', text: 'Deal 7.' },
  { id: 'tidewall', name: 'Tidewall', suit: 'tide', cost: 1, value: 3, kind: 'WARD', text: 'Gain 3 Ward.' },
  { id: 'shell-bulwark', name: 'Shell Bulwark', suit: 'tide', cost: 3, value: 6, kind: 'WARD', text: 'Gain 6 Ward.' },
  { id: 'anchor-ward', name: 'Anchor Ward', suit: 'tide', cost: 4, value: 8, kind: 'WARD', text: 'Gain 8 Ward.' },
  { id: 'zephyr-balm', name: 'Zephyr Balm', suit: 'gale', cost: 1, value: 3, kind: 'MEND', text: 'Heal 3.' },
  { id: 'lantern-hymn', name: 'Lantern Hymn', suit: 'gale', cost: 2, value: 5, kind: 'MEND', text: 'Heal 5.' },
  { id: 'dawn-chorus', name: 'Dawn Chorus', suit: 'gale', cost: 4, value: 8, kind: 'MEND', text: 'Heal 8.' },
  { id: 'thornwick', name: 'Thornwick', suit: 'thorn', cost: 1, value: 2, kind: 'DRAIN', text: 'Deal 2, heal 1.' },
  { id: 'briar-hound', name: 'Briar Hound', suit: 'thorn', cost: 2, value: 3, kind: 'DRAIN', text: 'Deal 3, heal 2.' },
  { id: 'gloam-sap', name: 'Gloam Sap', suit: 'thorn', cost: 4, value: 6, kind: 'DRAIN', text: 'Deal 6, heal 2.' },
];

/** How the twelve cards above are packed into one 16-card deck. */
export const DECK_RECIPE = [
  ['spark-kit', 2],
  ['cinder-lance', 1],
  ['pyre-crown', 1],
  ['tidewall', 2],
  ['shell-bulwark', 2],
  ['anchor-ward', 1],
  ['zephyr-balm', 2],
  ['lantern-hymn', 1],
  ['dawn-chorus', 1],
  ['thornwick', 1],
  ['briar-hound', 1],
  ['gloam-sap', 1],
];

const DRAIN_HEAL = { 'thornwick': 1, 'briar-hound': 2, 'gloam-sap': 2 };

export function makeDeck() {
  const deck = [];
  for (const [id, count] of DECK_RECIPE) {
    const base = CARD_POOL.find((card) => card.id === id);
    for (let i = 0; i < count; i += 1) deck.push({ ...base, heal: DRAIN_HEAL[id] ?? 0 });
  }
  return deck;
}
