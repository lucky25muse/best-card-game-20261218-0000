# Lanternfall — A Duel of Ember & Moth

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/lucky25muse/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/lucky25muse/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**A complete, original turn-based card duel that runs offline in a desktop browser.** You are the
Lamplighter against the Moth Queen at a lamplit table: 20 Resolve each, a 16-card deck each, five
cards in hand, and an Ember pool that grows one each turn. Click a card, cast it, and break the
Moth Queen's Resolve before she breaks yours. Plain HTML/CSS/ES modules — no library, no network,
no build step.

## How a duel plays

- **The table** — your hand fans along the bottom with every card's cost in its top-left gem, its
  suit emblem top-right, its name, a big value number, a kind ribbon and its rule text. The Moth
  Queen's hand sits face-down at the top; both duelists' Resolve and Ward are on their panels, and
  the last card each side cast stays face-up in the middle.
- **Four suits, four jobs** — **Ember** strikes (`Deal N`), **Tide** wards (`Gain N Ward`, which
  soaks damage before Resolve), **Thorn** drains (`Deal N, heal M`), **Gale** mends (`Heal N`).
  Every turn you draw one card and refill Ember (3 on turn 1, up to 7); cast as many affordable
  cards as you like, then end the turn.
- **The rival** — the Moth Queen draws and casts with the same rules from her own deck, weighing
  lethal, damage, Ward and healing each turn (see `game/src/rival.js`).
- **Endings** — drop her Resolve to 0 for the VICTORY screen; if yours hits 0, the DEFEAT screen
  shows the rival's remaining Resolve and the duel's tally. Sound is synthesised live with Web
  Audio (press `M` to mute).

## Play it

```sh
node serve.ts            # serves game/ on http://localhost:8080
# or hand in the entry the way the grader does:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Controls: click a card to select it, then click it again or press `Space` to cast; `1`–`6` select by
position; `E` ends the turn; `Esc` deselects; `M` mutes. `?seed=N` fixes the shuffle and rival
choices; `?shot=title|table|victory|defeat` stages one deterministic scene for a screenshot.

## Screenshots

`screenshots/` holds four real renders of the game's own code, captured over CDP from the live
canvas: `1-table.jpg` (the cover — turn 4 of a duel, showing both hands, both life totals, Ember,
the last cards cast and a card selected to cast), `2-title.jpg` (the title screen),
`3-victory.jpg` (a won duel) and `4-defeat.jpg` (a lost one).

## Layout

- `game/index.html` — the page; loads the ES modules.
- `game/src/config.js` — every tuning number, colour and layout measure.
- `game/src/random.js` — seeded generator and shuffle.
- `game/src/cards.js` — the four suits and the twelve cards with their costs and rules.
- `game/src/duel.js` — pure rules: decks, hands, Ember, Ward, damage, healing, turns, endings.
- `game/src/rival.js` — the Moth Queen's card scoring and choice.
- `game/src/render.js` — all canvas drawing: backdrop, cards, panels, title and result screens.
- `game/src/input.js` — mouse and keyboard listeners normalised into game intents.
- `game/src/audio.js` — Web Audio synthesised sounds (no audio files).
- `game/src/shots.js` — deterministic screenshot scenes played by the real rules.
- `game/src/main.js` — boot, scaling, the frame loop and input flow.
- `main.ts` — hands `game/` and `screenshots/` in and writes `dossier.json` via the vendored library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
