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

## Eras

The lobby lets you draft from this season, from one or more eras (2000s, 2010s, 2020s), or from all time. The data starts in 1999, so the 2000s era runs 1999 to 2009.

- In an era draft each player counts once, with their best season from the chosen eras and the team they played most games for that year. A roll shows the best few players at each position.
- `pipeline/build_eras.py` writes `web/data/eras.js` and `backend/app/data/eras.csv`. The era list is at the top of that script. Run it once a year, after the regular season.
- nflverse is missing three games from 1999 and 2000. Their stats were added by hand from published box scores; see [pipeline/data](pipeline/data/README.md).

## Live player data

The game drafts from current NFL rosters, refreshed every day.

- `.github/workflows/update-players.yml` runs every morning (about 6 AM Eastern) and can be run by hand from the Actions tab.
- It calls `pipeline/update_players.py`, which pulls rosters and stats from [nflverse](https://github.com/nflverse) with `nflreadpy`, then writes `web/players.js` (for the site) and `backend/app/data/players_current.csv` (for the Python engine).
- A player's team is his team on the latest weekly roster, so trades, signings and cuts show up the next day. Only players on an active roster can be drafted (injured reserve, practice squad, cut and free agents drop out).
- Points are season-to-date PPR, counting every team he played for. Kickers: FG under 40 yds = 3, 40–49 = 4, 50+ = 5, PAT = 1, misses −1. D/ST: sack 1, INT 2, fumble recovery 2, safety 2, blocked kick 2, TD 6, plus points-allowed tiers (0 = 10 down to 35+ = −4).
- In the offseason it keeps last season's points but uses the newest rosters, so free-agent moves still count.
- If something looks wrong it keeps yesterday's file instead of publishing it. The 2024 file lives in `web/data/players_2024.js` for the tests.
