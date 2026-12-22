# Roll & Draft · Fantasy NFL Game

A turn-based fantasy football roster-building game. Each turn, a random NFL
team is "rolled" and the active player drafts one player from that team's
roster into an open fantasy slot (QB, RB1, RB2, WR1, WR2, TE, FLEX, D/ST, K).
Highest total fantasy points wins.

**Play it:** [ayank.org/roll-and-draft](https://ayank.org/roll-and-draft)

## Made by
- **[Arjit Nayak](https://arjitnayak.com/)** ([GitHub](https://github.com/arjitnayak)) — came up with the game, wrote the rules, explored the 2024 data and built the original Python engine and tests ([original repo](https://github.com/arjitnayak/fantasy-nfl-game))
- **[Ayan Khan](https://github.com/AK47445)** — web version, hosting, and the data pipeline

## Project structure
- `index.html`, `web/` — the browser game (lobby, roll, draft board, results). No build step.
  - `web/engine.js` — the game engine, ported from `backend/app/domain`
  - `web/players.js` — 2024 player data, same as `backend/app/data/players_2024.csv`
  - `web/tests/engine.test.js` — engine tests (`node web/tests/engine.test.js`)
- `backend/app/domain/` — core game logic in Python (players, rosters, turn engine)
- `backend/app/api/` — FastAPI routes (planned)
- `backend/app/db/` — persistence layer (planned)
- `notebooks/` — data exploration

## Status
The rules are done and the web game is playable. See [PLAN.md](PLAN.md) for what's left and who's doing it.

## Run it locally
```bash
python3 -m http.server 8000     # open http://localhost:8000
node web/tests/engine.test.js
cd backend && pytest
```
