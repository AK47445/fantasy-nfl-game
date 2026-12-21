import csv
from pathlib import Path
from app.domain.player import Player

DEFAULT_CSV = Path(__file__).resolve().parent.parent / "data" / "players_2024.csv"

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
