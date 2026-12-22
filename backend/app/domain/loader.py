import csv
from pathlib import Path
from app.domain.player import Player

DEFAULT_CSV = Path(__file__).resolve().parent.parent / "data" / "players_2024.csv"
SEASONS_CSV = DEFAULT_CSV.parent / "seasons.csv"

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

def load_players_for_years(years: set[int]) -> dict[str, list[Player]]:
    """
    Players for a draft from past years. Each player counts once, with their best
    season from the chosen years, on the team they played for that season

    Args:
        years: Seasons to draft from, e.g. {1999, 2025}. The data starts in 1999

    Returns:
        A dict mapping team abbreviation to that team's players
    """
    best: dict[str, Player] = {}
    with open(SEASONS_CSV, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            points = float(row["fantasy_points_ppr"])
            current = best.get(row["player_id"])
            if int(row["season"]) in years and (current is None or points > current.fantasy_points):
                best[row["player_id"]] = Player.create(
                    name=row["player_display_name"],
                    position=row["position"],
                    team=row["recent_team"],
                    fantasy_points=points,
                )
    players_by_team: dict[str, list[Player]] = {}
    for player in best.values():
        players_by_team.setdefault(player.team, []).append(player)
    return players_by_team
