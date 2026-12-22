import json
from pathlib import Path
from app.domain.loader import load_era_players, load_players_by_team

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

ALL_TIME = [(1999, 2009), (2010, 2019), (2020, 2025)]

def find(players_by_team, name):
    return [(team, p.fantasy_points) for team, players in players_by_team.items() for p in players if p.name == name]

def test_era_player_counts_once_with_best_season_in_the_chosen_eras():
    assert find(load_era_players([(2010, 2019)]), "Tom Brady") == [("NE", 366.3)]
    assert find(load_era_players([(2020, 2025)]), "Tom Brady") == [("TB", 374.7)]
    assert find(load_era_players([(2010, 2019), (2020, 2025)]), "Tom Brady") == [("TB", 374.7)]
    assert find(load_era_players(ALL_TIME), "Tom Brady") == [("NE", 390.0)]

def test_missing_1999_game_is_included():
    # 4,353 passing yards, 41 TDs, 13 INTs: Warner's full 16-game season
    assert find(load_era_players([(1999, 2009)]), "Kurt Warner") == [("LA", 319.3)]

def test_all_time_has_32_teams_and_short_lists():
    teams = load_era_players(ALL_TIME)
    assert len(teams) == 32
    assert max(len(players) for players in teams.values()) <= 31
