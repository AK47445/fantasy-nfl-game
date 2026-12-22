import json
from pathlib import Path
from app.domain.loader import load_players_by_team, load_players_for_years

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

ALL_TIME = set(range(1999, 2026))

def find(players_by_team, name):
    return [(team, p.fantasy_points) for team, players in players_by_team.items() for p in players if p.name == name]

def test_player_counts_once_with_best_season_from_the_chosen_years():
    assert find(load_players_for_years({2011}), "Tom Brady") == [("NE", 366.3)]
    assert find(load_players_for_years({2011, 2021}), "Tom Brady") == [("TB", 374.7)]
    assert find(load_players_for_years(ALL_TIME), "Tom Brady") == [("NE", 390.0)]
    assert find(load_players_for_years({1999, 2025}), "Tom Brady") == []

def test_missing_1999_game_is_included():
    # 4,353 passing yards, 41 TDs, 13 INTs: Warner's full 16-game season
    assert find(load_players_for_years({1999}), "Kurt Warner") == [("LA", 319.3)]

def test_every_player_who_scored_is_in_a_season():
    # 541 players and 31 defenses, before the Texans joined
    assert sum(len(players) for players in load_players_for_years({1999}).values()) == 572
    assert len(load_players_for_years(ALL_TIME)) == 32
