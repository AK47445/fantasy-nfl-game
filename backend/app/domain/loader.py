import csv
from pathlib import Path
from app.domain.player import Player

DEFAULT_CSV = Path(__file__).resolve().parent.parent / "data" / "players_2024.csv"
ERAS_CSV = DEFAULT_CSV.parent / "eras.csv"

# Lists stop at the best few per team and position, or a roll would show over 100 names
ERA_DEPTH = {"QB": 5, "RB": 8, "WR": 8, "TE": 5, "K": 4, "DST": 1}

def load_players_by_team(csv_path: str | Path = DEFAULT_CSV) -> dict[str, list[Player]]:
    """
    Read the season CSV and group players by their NFL team

    Args:
        csv_path: Path to a CSV with player_display_name, position, recent_team, fantasy_points_ppr columns

    Returns:
        A dict mapping team abbreviation to that team's players
    """
    players_by_team: dict[str, list[Player]] = {}
    with open(csv_path, newline="") as f:
        for row in csv.DictReader(f):
            player = Player.create(
                name=row["player_display_name"],
                position=row["position"],
                team=row["recent_team"],
                fantasy_points=float(row["fantasy_points_ppr"]),
            )
            players_by_team.setdefault(player.team, []).append(player)
    return players_by_team

def load_era_players(spans: list[tuple[int, int]]) -> dict[str, list[Player]]:
    """
    Players for an era draft. Each player counts once, with their best season
    in the chosen eras, on the team they played for that season

    Args:
        spans: First and last season of each era as listed in web/data/eras.js, e.g. [(1999, 2009), (2020, 2025)]

    Returns:
        A dict mapping team abbreviation to that team's players
    """
    best: dict[str, dict] = {}
    with open(ERAS_CSV, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            points = float(row["fantasy_points_ppr"])
            if any(first <= int(row["season"]) <= last for first, last in spans):
                current = best.get(row["player_id"])
                if current is None or points > float(current["fantasy_points_ppr"]):
                    best[row["player_id"]] = row

    players_by_team: dict[str, list[Player]] = {}
    for row in sorted(best.values(), key=lambda r: -float(r["fantasy_points_ppr"])):
        team = players_by_team.setdefault(row["recent_team"], [])
        if sum(p.position == row["position"] for p in team) < ERA_DEPTH[row["position"]]:
            team.append(Player.create(
                name=row["player_display_name"],
                position=row["position"],
                team=row["recent_team"],
                fantasy_points=float(row["fantasy_points_ppr"]),
            ))
    return players_by_team
