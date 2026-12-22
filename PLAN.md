# Roll & Draft: plan to finish

The game rules work: Arjit's Python engine (`backend/app/domain`) passes its tests, and there is now a playable web version (`index.html` + `web/`) that ports the same engine to JavaScript. It will live at **ayank.org/roll-and-draft**.

This plan splits what's left so we can work at the same time without stepping on each other.

## How the project fits together

| Part | Where | What it does | Status |
|---|---|---|---|
| Python engine | `backend/app/domain` | The official rules: snake order, rolls, roster slots, CPU picks | Done, 9 tests |
| Web game | `index.html`, `web/engine.js` | The same rules in the browser: lobby, roll, pick, rosters, results | Playable, 13 tests |
| Player data | `backend/app/data/players_2024.csv` → `web/players.js` | 635 players, 2024 PPR totals | Done for 2024 |
| Data pipeline | `pipeline/` (new) | Nightly current-season stats → one clean table → `players.json` for the web | Not started |
| API | `backend/app/api` | Only needed for online multiplayer | Later, maybe |

**Main decision:** the website is a static page, so it costs nothing to host and never goes down. The browser runs the game. The Python engine stays as the reference version, and both engines must pass the same test cases (see *Keeping the two engines in sync*).

## Who does what

### Arjit: game rules and gameplay
You know the engine best, so you own how the game plays.

1. **Rules in Python to match the web version**
   - Add a `snake` option to `build_turn_order` (the web version already has it).
   - Make `standings()` report ties instead of letting the first name win.
   - Make `roll_team()` return the same team if called twice in one turn (the web version does this so a refresh can't re-roll).
2. **Game modes**
   - Solo high score: one person fills a roster and tries to beat their best total (save it in the browser with `localStorage`).
   - Hidden points mode is built in the web lobby already. Decide if it should be the default.
3. **Smarter CPUs**
   - Right now a CPU always takes the highest-scoring player. Add 2 or 3 difficulty levels, for example "Easy" picks randomly from the top 3, and "Hard" saves FLEX for last and thinks about scarce positions (TE, K).
   - Write the logic once in Python, then port it to `web/engine.js`.
4. **Rule decisions** in the table below. Write the final answer next to each one.

### Ayan: data, website and shipping
You own where the data comes from and how the game gets to people.

1. **Fix the traded-player bug** in the notebook: count games per team *before* combining weekly rows. 8 of the 18 traded players are on the wrong team (Davante Adams shows as Raiders, should be Jets).
2. **Data pipeline** (`pipeline/`)
   - `ingest.py` pulls weekly stats with `nflreadpy` into `raw/` Parquet.
   - dbt models build `player_season_points` in DuckDB, with tests: not null, unique, points ≥ 0.
   - Calculate K and D/ST points from raw stats with the formulas in the overview PDF (section 4), since the new source doesn't give them.
   - Export `players_current.json` in the same shape as `web/players.js`: `[name, position, team, points, games]`.
   - GitHub Actions runs it nightly during the season.
3. **Web game uses live data**: load `players_current.json` when it exists, fall back to 2024. Add a season picker in the lobby (2024 / current).
4. **Website**: hosting at ayank.org/roll-and-draft, add it to the portfolio as a team project, add analytics, write the README.
5. **CI**: a GitHub Action that runs `pytest` and `node web/tests/engine.test.js` on every pull request.

### Together
- Play it a lot and keep a list of what feels off.
- Review each other's pull requests. Neither of us merges our own.
- Final polish: sounds, a share card with your final roster, mobile testing.

## Rule decisions

| Question | Web version today | Final answer |
|---|---|---|
| What happens in a tie? | Declared a tie | |
| Automatic re-roll when nobody fits? | Yes, re-roll | |
| How many players? | 2 to 12 | |
| Points visible while drafting? | On by default, can turn off | |
| D/ST scoring formula | Using the 2024 FantasyPros totals | |
| Early in a season (all zeros)? | Not handled yet | |
| Lock points when a game starts? | Yes, data loads once per game | |

## Keeping the two engines in sync

Every rule lives in two places, so we test both with the same cases:

1. Write the case in Python first (`backend/tests`).
2. Add the same case to `web/tests/engine.test.js`.
3. A rule change isn't done until both pass.

## Milestones

| When | Goal | Owner |
|---|---|---|
| Week 1 | Repo set up, CI running, web game live at ayank.org/roll-and-draft | Ayan |
| Week 1 | Python rules match the web version (snake toggle, ties, roll lock) | Arjit |
| Week 2 | Traded-player fix, K and D/ST formulas written down and tested | Ayan |
| Week 2 | CPU difficulty levels in Python and web | Arjit |
| Week 3 | Nightly pipeline produces `players_current.json` | Ayan |
| Week 3 | Solo high-score mode | Arjit |
| Week 4 | Season picker, polish, share card, launch post | Both |

## How we work

- `main` is what's live on the website. Never push straight to it.
- Make a branch per task: `arjit/cpu-difficulty`, `ayan/pipeline-ingest`.
- Open a pull request, link the issue, ask the other person to review.
- Each task above should be a GitHub issue with the owner assigned.

## Running it

```bash
# web game
python3 -m http.server 8000      # then open http://localhost:8000
node web/tests/engine.test.js     # 13 engine tests

# python engine
cd backend && pip install -r requirements.txt && pytest
python -m app.domain.play_game   # terminal version
```
