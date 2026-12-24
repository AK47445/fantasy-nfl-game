"""Daily player update for Roll & Draft.

Pulls the latest NFL rosters and stats from nflverse (via nflreadpy) and writes
the player list the game drafts from:

  web/players.js                        what the website loads
  backend/app/data/players_current.csv  same rows, for the Python engine

Rules
- Team = the team a player is on in the latest weekly roster, so trades,
  signings and cuts show up the next time this runs.
- Only players on an active roster (status ACT or INA) are draftable.
  Injured reserve, practice squad, cut, retired and free agents drop out.
- Points = PPR fantasy points for the whole regular season so far,
  no matter which team they were scored for.
- Kickers and team defenses use the formulas below.
- In the offseason (no games yet), points come from last season and
  teams come from the newest roster, so free agency moves still count.

Run it:  python pipeline/update_players.py
"""
from __future__ import annotations

import csv
import datetime as dt
import json
import sys
from pathlib import Path

import nflreadpy as nfl
import polars as pl

ROOT = Path(__file__).resolve().parents[1]
OUT_JS = ROOT / "web" / "players.js"
OUT_CSV = ROOT / "backend" / "app" / "data" / "players_current.csv"
OUT_LINES = ROOT / "web" / "data" / "statlines.js"

ACTIVE = {"ACT", "INA"}
SKILL = {"QB", "RB", "WR", "TE", "K"}
TEAMS = {
    "ARI", "ATL", "BAL", "BUF", "CAR", "CHI", "CIN", "CLE", "DAL", "DEN", "DET", "GB",
    "HOU", "IND", "JAX", "KC", "LA", "LAC", "LV", "MIA", "MIN", "NE", "NO", "NYG",
    "NYJ", "PHI", "PIT", "SEA", "SF", "TB", "TEN", "WAS",
}
DST_NAMES = {
    "ARI": "Arizona Cardinals", "ATL": "Atlanta Falcons", "BAL": "Baltimore Ravens",
    "BUF": "Buffalo Bills", "CAR": "Carolina Panthers", "CHI": "Chicago Bears",
    "CIN": "Cincinnati Bengals", "CLE": "Cleveland Browns", "DAL": "Dallas Cowboys",
    "DEN": "Denver Broncos", "DET": "Detroit Lions", "GB": "Green Bay Packers",
    "HOU": "Houston Texans", "IND": "Indianapolis Colts", "JAX": "Jacksonville Jaguars",
    "KC": "Kansas City Chiefs", "LA": "Los Angeles Rams", "LAC": "Los Angeles Chargers",
    "LV": "Las Vegas Raiders", "MIA": "Miami Dolphins", "MIN": "Minnesota Vikings",
    "NE": "New England Patriots", "NO": "New Orleans Saints", "NYG": "New York Giants",
    "NYJ": "New York Jets", "PHI": "Philadelphia Eagles", "PIT": "Pittsburgh Steelers",
    "SEA": "Seattle Seahawks", "SF": "San Francisco 49ers", "TB": "Tampa Bay Buccaneers",
    "TEN": "Tennessee Titans", "WAS": "Washington Commanders",
}
# schedules keep the old city for teams that moved; the stats use today's
MOVED = {"STL": "LA", "SD": "LAC", "OAK": "LV"}


def current_season(today: dt.date) -> int:
    """NFL seasons start in September; January and February belong to last year's."""
    return today.year if today.month >= 3 else today.year - 1


def col(df: pl.DataFrame, name: str) -> pl.Expr:
    return pl.col(name).fill_null(0) if name in df.columns else pl.lit(0)


def kicker_points(s: pl.DataFrame) -> pl.Expr:
    """FG 0-39 = 3, 40-49 = 4, 50+ = 5, PAT = 1, missed FG or PAT = -1."""
    short = col(s, "fg_made_0_19") + col(s, "fg_made_20_29") + col(s, "fg_made_30_39")
    return (
        short * 3
        + col(s, "fg_made_40_49") * 4
        + (col(s, "fg_made_50_59") + col(s, "fg_made_60_")) * 5
        + col(s, "pat_made")
        - col(s, "fg_missed")
        - col(s, "pat_missed")
    )


def allowed_points(pa: pl.Expr) -> pl.Expr:
    return (
        pl.when(pa == 0).then(10)
        .when(pa <= 6).then(7)
        .when(pa <= 13).then(4)
        .when(pa <= 20).then(1)
        .when(pa <= 27).then(0)
        .when(pa <= 34).then(-1)
        .otherwise(-4)
    )


def defense_rows(season: int, team_stats: pl.DataFrame, player_stats: pl.DataFrame) -> list[list]:
    """Team D/ST: sack 1, INT 2, fumble recovery 2, safety 2, blocked kick 2,
    defensive or return TD 6, plus points-allowed tiers per game."""
    # def_tds leaves out fumble returns; the team's own fumble_recovery_tds also counts its offense's
    fumble_tds = player_stats.filter(
        (pl.col("fumble_recovery_tds") > 0)
        & ((pl.col("fumble_recovery_opp") > 0) | (pl.col("fumble_recovery_own") == 0))
    ).group_by("team", "week").agg(pl.col("fumble_recovery_tds").sum().alias("fumble_return_tds"))
    t = team_stats.join(fumble_tds, on=["team", "week"], how="left")
    sched = nfl.load_schedules([season]).filter(
        (pl.col("game_type") == "REG") & pl.col("home_score").is_not_null()
    )
    allowed = pl.concat([
        sched.select(pl.col("home_team").alias("team"), pl.col("week"), pl.col("away_score").alias("pa")),
        sched.select(pl.col("away_team").alias("team"), pl.col("week"), pl.col("home_score").alias("pa")),
    ]).with_columns(pl.col("team").replace(MOVED))
    per_game = t.join(allowed, on=["team", "week"], how="inner").with_columns(
        (
            col(t, "def_sacks")
            + col(t, "def_interceptions") * 2
            + col(t, "fumble_recovery_opp") * 2
            + col(t, "def_safeties") * 2
            + (col(t, "def_punt_blocks") + col(t, "def_fg_blocks") + col(t, "def_pat_blocks")) * 2
            + (col(t, "def_tds") + col(t, "fumble_return_tds") + col(t, "special_teams_tds")) * 6
            + allowed_points(pl.col("pa"))
        ).alias("pts")
    )
    agg = per_game.group_by("team").agg(pl.col("pts").sum(), pl.len().alias("games"))
    return [
        [f"{DST_NAMES[r['team']]} D/ST", "DST", r["team"], round(float(r["pts"]), 1), int(r["games"])]
        for r in agg.iter_rows(named=True) if r["team"] in TEAMS
    ]


def current_rows(r: pl.DataFrame) -> pl.DataFrame:
    """Each player's newest weekly row, if his team still lists him. Someone who just stops appearing (cut without a
    "cut" row) would otherwise stay draftable for the rest of the season. Compared team by team, because a team on
    its bye has no row that week."""
    newest = r.group_by("team").agg(pl.col("week").max().alias("team_week"))
    last = r.sort("week").group_by("gsis_id").agg(pl.all().last()).join(newest, on="team", how="left")
    return last.filter(pl.col("week") == pl.col("team_week")).drop("team_week")


def latest_roster(season: int) -> tuple[pl.DataFrame, str]:
    """Each player's newest row: weekly rosters in season, the season roster in the offseason."""
    for loader, label in ((nfl.load_rosters_weekly, "weekly"), (nfl.load_rosters, "season")):
        try:
            r = loader([season])
        except Exception:
            continue
        if r.height == 0:
            continue
        if "week" in r.columns:
            label = f"week {int(r['week'].max())}"
            r = current_rows(r)
        return r, label
    raise RuntimeError(f"No roster data for {season}")


def stats_for(season: int) -> pl.DataFrame:
    try:
        s = nfl.load_player_stats([season])
    except Exception:
        return pl.DataFrame()
    return s.filter(pl.col("season_type") == "REG") if s.height else s


def team_stats_for(season: int) -> pl.DataFrame:
    return nfl.load_team_stats([season]).filter(pl.col("season_type") == "REG")



LINE_COLS = {  # what each number in a stat line is, in order
    "QB": ["passing_yards", "passing_tds", "passing_interceptions", "rushing_yards", "rushing_tds"],
    "RB": ["rushing_yards", "rushing_tds", "receptions", "receiving_yards", "receiving_tds"],
    "WR": ["receptions", "receiving_yards", "receiving_tds", "rushing_yards", "rushing_tds"],
    "TE": ["receptions", "receiving_yards", "receiving_tds", "rushing_yards", "rushing_tds"],
    "K": ["fg_made", "fg_att", "fg_long", "pat_made", "pat_att"],
}


def stat_lines(stats: pl.DataFrame, players: pl.DataFrame) -> dict:
    """Season totals behind each player's points, keyed "name|team" like the player list."""
    cols = sorted({c for v in LINE_COLS.values() for c in v if c in stats.columns})
    agg = stats.group_by("player_id").agg(
        *[(pl.col(c).max() if c == "fg_long" else pl.col(c).fill_null(0).sum()).alias(c) for c in cols]
    )
    out = {}
    for r in players.join(agg, on="player_id", how="left").iter_rows(named=True):
        name = r["display"] or r["name"]
        out[f"{name}|{r['team']}"] = [int(r.get(c) or 0) for c in LINE_COLS[r["position"]]]
    return out


def defense_lines(t: pl.DataFrame) -> dict:
    """D/ST: sacks, interceptions, fumble recoveries, touchdowns."""
    agg = t.group_by("team").agg(*[col(t, c).sum().alias(c) for c in ("def_sacks", "def_interceptions", "fumble_recovery_opp", "def_tds", "special_teams_tds")])
    return {f"{DST_NAMES[r['team']]} D/ST|{r['team']}": [round(float(r["def_sacks"]), 1), int(r["def_interceptions"]), int(r["fumble_recovery_opp"]), int(r["def_tds"] + r["special_teams_tds"])]
            for r in agg.iter_rows(named=True) if r["team"] in TEAMS}

def build(today: dt.date) -> tuple[list[list], dict]:
    season = current_season(today)
    roster, roster_label = latest_roster(season)

    stats_season, stats = season, stats_for(season)
    if stats.height == 0:  # offseason: last season's points, this season's teams
        stats_season, stats = season - 1, stats_for(season - 1)

    roster = roster.filter(
        pl.col("status").is_in(list(ACTIVE))
        & pl.col("position").is_in(list(SKILL))
        & pl.col("team").is_in(list(TEAMS))
        & pl.col("gsis_id").is_not_null()
    ).select(
        pl.col("gsis_id").alias("player_id"),
        pl.col("full_name").alias("name"),
        "position", "team",
        pl.col("espn_id").cast(pl.Int64, strict=False),
        (pl.col("rookie_year") == stats_season).fill_null(False).alias("rookie"),
    )

    points = stats.with_columns(
        pl.when(pl.col("position") == "K").then(kicker_points(stats))
        .otherwise(col(stats, "fantasy_points_ppr")).alias("pts")
    ).group_by("player_id").agg(
        pl.col("pts").sum(),
        pl.col("game_id").n_unique().alias("games"),
        pl.col("player_display_name").last().alias("display"),
    )

    players = roster.join(points, on="player_id", how="inner").filter(pl.col("games") > 0)
    statlines = stat_lines(stats, players)
    rows = [
        [r["display"] or r["name"], r["position"], r["team"], round(float(r["pts"]), 1), int(r["games"]), r["espn_id"]] + [None, 1] * r["rookie"]
        for r in players.iter_rows(named=True)
    ]
    rows += defense_rows(stats_season, team_stats_for(stats_season), stats)

    # every team needs at least one player per position or the roll can't fill a roster
    for team in TEAMS:
        have = {r[1] for r in rows if r[2] == team}
        missing = {"QB", "RB", "WR", "TE", "K", "DST"} - have
        if missing:
            print(f"warning: {team} has no {sorted(missing)}", file=sys.stderr)

    rows.sort(key=lambda r: (-r[3], r[0]))
    weeks = int(stats["week"].max()) if stats.height else 0
    meta = {
        "season": stats_season,
        "rosterSeason": season,
        "throughWeek": weeks,
        "roster": roster_label,
        "updated": today.isoformat(),
        "count": len(rows),
        "source": "nflverse via nflreadpy",
    }
    meta["statlines"] = statlines
    statlines.update(defense_lines(team_stats_for(stats_season)))
    return rows, meta


def write(rows: list[list], meta: dict) -> None:
    lines = meta.pop("statlines", {})
    OUT_LINES.write_text(
        "/* Generated by pipeline/update_players.py: the season stats behind each player's points, keyed name|team.\n"
        "   QB: pass yds, pass TD, INT, rush yds, rush TD. RB: rush yds, rush TD, catches, rec yds, rec TD.\n"
        "   WR/TE: catches, rec yds, rec TD, rush yds, rush TD. K: FG made, FG tried, longest, XP made, XP tried.\n"
        "   D/ST: sacks, INT, fumble recoveries, TD. */\n"
        "(typeof window!==\"undefined\"?window:globalThis).FNG_LINES=" + json.dumps(lines, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    label = (
        f"{meta['season']} season through week {meta['throughWeek']}"
        if meta["season"] == meta["rosterSeason"]
        else f"{meta['season']} points, {meta['rosterSeason']} rosters"
    )
    body = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
    OUT_JS.write_text(
        f"/* Generated by pipeline/update_players.py. {label}, PPR points, rosters as of {meta['roster']}. "
        f"[name, position, team, points, games, ESPN id for the photo], and rookies end in null, 1 */\n"
        '(typeof window!=="undefined"?window:globalThis).FNG_DATA='
        + json.dumps({**meta, "label": label}, separators=(",", ":")) + ";\n"
        '(typeof window!=="undefined"?window:globalThis).FNG_PLAYERS=' + body + ";\n"
        'if(typeof module!=="undefined")module.exports=globalThis.FNG_PLAYERS;\n',
        encoding="utf-8",
    )
    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    with OUT_CSV.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["player_display_name", "position", "fantasy_points_ppr", "recent_team", "games_played"])
        for name, pos, team, pts, games, *_ in rows:
            w.writerow([name, pos, pts, team, games])


if __name__ == "__main__":
    day = dt.date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else dt.date.today()
    rows, meta = build(day)
    if len(rows) < 300:
        sys.exit(f"Only {len(rows)} players came back; keeping the old file.")
    write(rows, meta)
    print(f"Wrote {len(rows)} players ({meta['season']} season, rosters {meta['roster']}).")
