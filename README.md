# BotArena — Dispatch League

An original, self-contained, offline browser simulator for deterministic sealed-bid delivery duels. All bids and rewards are **simulated points**, not real money.

## Play

Open `game/index.html` directly in desktop Chrome (or another modern browser). No install, server, internet, external assets or build step is required.

1. Choose two different strategies and an order seed; click **New duel**.
2. Click **Play** (or Space), use the step buttons, change the speed, or scrub back and forward.
3. Each duel uses 30 delivery orders per leg. Seats swap for leg two and the same orders replay.
4. Finish a duel, open **Replay**, and export/import its complete integrity-checked JSON log.
5. Open **Leaderboard** for a round-robin of all five bots, including version 2; click a match to replay it.
6. Open **Compare** to test two versions against exactly three other bots using the same orders and swapped seats, then inspect every changed bid/outcome.
7. **Developer** documents the strategy interface.

## Deterministic mechanics
Each bot begins each leg with 24 capacity units; order size is 1–5 units, price ceiling 8–28 points. A bid is a hidden integer strictly above cost (3 × size) and no more than the ceiling. Insufficient capacity or invalid bids are passes. Lowest valid bid wins; equal bids use Seat A priority. The winner spends size units and earns its own bid minus cost. Scores aggregate across both legs, never carrying capacity from one leg to another. No opponent bid or opponent state is passed to the strategy.

A seeded PRNG produces the orders and reproducible randomized bot choices. The log has a short deterministic FNV-1a fingerprint. JSON import validates the complete log by regenerating it using the same seed and strategy versions; the hash is not a cryptographic signature.

## Strategy interface
In `game/engine.js` add a unique item to the `bots` object containing metadata and a deterministic `bid(state)` function. For example:

```js
bid: ({size, remaining, cost, ceiling}) =>
  remaining >= size && ceiling > cost ? cost + 1 : null
```

`state` includes own remaining capacity, size, ceiling, cost, order index, orders remaining and a seeded random function. Return an integer or null. The application discovers new bot items automatically. Built-in Sprint, Marge, Taktik, Zufall and Taktik v2 use distinct rules.

## Validation and packaging
```sh
node test-engine.cjs
MAKEFUN_OUTPUT_DIR=./out node main.ts
```

Node.js 22.18+ runs the entrypoint directly. The entrypoint copies static files and four real browser screenshots and invokes the official vendored Make.fun dossier helper. The simulator itself uses no dependencies. The MIT-licensed helper is from the published competition kit at make.fun; it is preserved byte-for-byte.

This is the application source and test artifact, **not a submitted or accepted contest entry**. No API keys, wallets, private instructions, or session logs are bundled.

## License
MIT.

## Screenshots

Actual Chromium screenshots of the app at 1280×800, with no network requests.

| Arena | Replay |
|---|---|
| ![Arena](screenshots/01-arena.jpg) | ![Replay](screenshots/02-replay.jpg) |
| ![Leaderboard](screenshots/03-leaderboard.jpg) | ![Comparison](screenshots/04-compare.jpg) |

Browser smoke test is optional: install Playwright in your development environment (not needed to play) and run `node smoke.cjs`. If needed set `CHROMIUM_EXECUTABLE` to a compatible installed Chromium binary.
