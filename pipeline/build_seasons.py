"""Past seasons for Roll & Draft: every finished season since 1999.

Everyone who scored is listed for every season, on the team they played most
games for that year. Writes:

  web/data/seasons.js           what the website loads
  backend/app/data/seasons.csv  same rows, for the Python engine

Run it once a year, after the regular season:  python pipeline/build_seasons.py
"""
from __future__ import annotations

import csv
import datetime as dt
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import nflreadpy as nfl
import polars as pl

from update_players import ROOT, SKILL, TEAMS, current_season, defense_rows, kicker_points, stats_for, team_stats_for

FIRST_SEASON = 1999  # the oldest season nflverse has stats for

MISSING = Path(__file__).parent / "data"
OUT_JS = ROOT / "web" / "data" / "seasons.js"
OUT_CSV = ROOT / "backend" / "app" / "data" / "seasons.csv"


def add_missing(stats: pl.DataFrame, season: int, filename: str) -> pl.DataFrame:
    """Add the hand-entered games that nflverse doesn't have (see data/README.md)."""
    extra = pl.read_csv(MISSING / filename).filter(pl.col("season") == season)
    extra = extra.filter(~pl.col("game_id").is_in(stats["game_id"].unique().to_list()))
    if "passing_yards" in extra.columns:
        extra = extra.with_columns((
            pl.col("passing_yards") / 25 + pl.col("passing_tds") * 4 - pl.col("passing_interceptions") * 2
            + (pl.col("rushing_yards") + pl.col("receiving_yards")) / 10
            + (pl.col("rushing_tds") + pl.col("receiving_tds") + pl.col("fumble_recovery_tds")) * 6
            + pl.col("receptions") - pl.col("fumbles_lost_total") * 2
        ).alias("fantasy_points_ppr"), pl.lit(0).alias("fumble_recovery_own"))
    return pl.concat([stats, extra], how="diagonal_relaxed")


def positions(season: int) -> pl.DataFrame:
    """Position on that season's roster; nflverse's stats only have each player's latest one."""
    return nfl.load_rosters([season]).filter(pl.col("gsis_id").is_not_null()).group_by("gsis_id").agg(
        pl.col("position").last().alias("roster_position"), pl.col("full_name").last()
    )


def season_rows(season: int) -> list[tuple]:
    """(player id, name, position, team, points, games, season) for everyone who scored."""
    stats = add_missing(stats_for(season), season, "missing_player_games.csv")
    team_stats = add_missing(team_stats_for(season), season, "missing_team_games.csv")

    # most games; an equal split goes to the first team alphabetically, like the 2024 data
    team = (
        stats.filter(pl.col("team").is_in(list(TEAMS)))
        .group_by("player_id", "team").len()
        .sort(["len", "team"], descending=[True, False])
        .group_by("player_id", maintain_order=True).agg(pl.col("team").first())
    )
    totals = stats.group_by("player_id").agg(
        pl.col("fantasy_points_ppr").sum().alias("skill_pts"),
        kicker_points(stats).sum().alias("kick_pts"),
        pl.col("game_id").n_unique().alias("games"),
        pl.col("player_display_name").drop_nulls().last().alias("name"),
        pl.col("position").drop_nulls().last(),
    ).join(team, on="player_id").join(positions(season), left_on="player_id", right_on="gsis_id", how="left")

    rows = []
    for r in totals.iter_rows(named=True):
        pos = r["roster_position"]
        if pos not in SKILL:  # FB, SPEC, KR and so on
            pos = "RB" if r["position"] == "FB" else r["position"]
        points = round(float(r["kick_pts"] if pos == "K" else r["skill_pts"]), 1)
        if pos in SKILL and points > 0:
            rows.append((r["player_id"], r["name"] or r["full_name"], pos, r["team"], points, r["games"], season))
    rows += [(f"dst-{t}", name, pos, t, pts, games, season)
             for name, pos, t, pts, games in defense_rows(season, team_stats, stats)]
    return rows


def photo_ids() -> dict[str, int | str | list[str] | None]:
    """Each player's photo: an ESPN id, or for players ESPN has no picture of (data/photos.csv)
    an NFL.com image path, a Wikipedia [file, author, license, license link], or None."""
    p = nfl.load_players().select("gsis_id", pl.col("espn_id").cast(pl.Int64, strict=False)).drop_nulls()
    photos = dict(p.iter_rows())
    with (MISSING / "photos.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            photos[r["player_id"]] = {
                "nfl": r["photo"],
                "wikipedia": [r["photo"], r["author"], r["license"], r["license_url"]],
                "none": None,
            }[r["source"]]
    return photos


def rookie_years() -> dict[str, int]:
    return dict(nfl.load_players().select("gsis_id", "rookie_season").drop_nulls().iter_rows())


def write(rows: list[tuple], photos: dict, rookies: dict[str, int]) -> None:
    players: dict[str, list] = {}  # one entry per player keeps the web file small
    for player_id, name, pos, team, points, games, season in rows:
        players.setdefault(player_id, [name, [], photos.get(player_id), rookies.get(player_id)])[1].append([season, pos, team, points, games])
        players[player_id][0] = name
    lines = ",\n".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in players.values())
    OUT_JS.write_text(
        "/* Generated by pipeline/build_seasons.py. PPR points for every season since 1999. "
        "[name, [[season, position, team, points, games], ...], photo (see photo_ids), rookie year] */\n"
        f'(typeof window!=="undefined"?window:globalThis).FNG_SEASONS=[\n{lines}\n];\n'
        'if(typeof module!=="undefined")module.exports=globalThis.FNG_SEASONS;\n',
        encoding="utf-8",
    )
    with OUT_CSV.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["player_id", "player_display_name", "position", "recent_team", "fantasy_points_ppr", "games_played", "season"])
        w.writerows(rows)


if __name__ == "__main__":
    last = current_season(dt.date.today()) - 1
    with ThreadPoolExecutor(6) as pool:  # downloads, one season each
        seasons = pool.map(season_rows, range(FIRST_SEASON, last + 1))
    rows = [r for season in seasons for r in sorted(season, key=lambda r: (-r[4], r[0]))]
    write(rows, photo_ids(), rookie_years())
    print(f"Wrote {len(rows)} player seasons, {FIRST_SEASON} to {last}.")
