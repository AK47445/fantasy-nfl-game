import json
from pathlib import Path
from app.domain.loader import load_players_by_team

WEB_DATA = Path(__file__).resolve().parents[2] / "web" / "data" / "players_2024.js"

def test_traded_players_are_on_the_team_they_played_most_games_for():
    team_of = {p.name: team for team, players in load_players_by_team().items() for p in players}
    expected = {
        "Davante Adams": "NYJ", "Amari Cooper": "BUF", "Cam Akers": "MIN",
        "Diontae Johnson": "CAR", "Marquez Valdes-Scantling": "NO", "Tim Boyle": "MIA",
        "Greg Joseph": "NYG", "Brayden Narveson": "GB", "DeAndre Hopkins": "KC",
    }
    assert {name: team_of[name] for name in expected} == expected

def test_web_2024_data_has_the_same_teams():
    line = next(l for l in WEB_DATA.read_text(encoding="utf-8").splitlines() if "FNG_PLAYERS=[" in l)
    web = {(name, team) for name, _, team, _, _ in json.loads(line.split("FNG_PLAYERS=")[1].rstrip(";"))}
    python = {(p.name, team) for team, players in load_players_by_team().items() for p in players}
    assert web == python
