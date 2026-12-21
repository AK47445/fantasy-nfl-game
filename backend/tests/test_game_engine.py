import pytest
from app.domain.game_engine import Game_Engine, build_turn_order
from app.domain.loader import load_players_by_team
from app.domain.participant import Participant
from app.domain.player import Player

def two_players():
    return Participant("a", "A", False), Participant("b", "B", True)

def test_snake_order_gives_double_picks():
    a, b = two_players()
    order = build_turn_order([a, b], shuffle=False)
    assert [p.id for p in order[:6]] == ["a", "b", "b", "a", "a", "b"]
    assert len(order) == 18

def test_engine_follows_snake_order():
    a, b = two_players()
    engine = Game_Engine([a, b], load_players_by_team(), pick_order=build_turn_order([a, b], shuffle=False))
    seen = []
    for _ in range(4):
        seen.append(engine.current_participant().id)
        engine.make_ai_pick()
    assert seen == ["a", "b", "b", "a"]

def test_cannot_repick_drafted_player():
    a, b = two_players()
    qb1 = Player.create("Qb One", "QB", "KC", 300)
    qb2 = Player.create("Qb Two", "QB", "KC", 200)
    engine = Game_Engine([a, b], {"KC": [qb1, qb2]}, pick_order=build_turn_order([a, b], shuffle=False))
    engine.roll_team()
    engine.make_pick(qb1, "QB")
    team, options = engine.roll_team()
    assert options == [qb2]
    with pytest.raises(ValueError):
        engine.make_pick(qb1, "QB")

def test_roll_skips_teams_with_nothing_that_fits():
    a, b = two_players()
    qb = Player.create("Qb", "QB", "KC", 300)
    k = Player.create("Kicker", "K", "SF", 100)
    engine = Game_Engine([a, b], {"KC": [qb], "SF": [k]}, pick_order=[a, a])
    engine.roll_team()
    engine.make_pick(qb if engine.rolled_team == "KC" else k, "QB" if engine.rolled_team == "KC" else "K")
    # a's only remaining usable player is on the other team, every time
    for _ in range(20):
        team, options = engine.roll_team()
        assert len(options) == 1 and team == options[0].team

def test_must_pick_from_rolled_team():
    a, b = two_players()
    qb = Player.create("Qb", "QB", "KC", 300)
    k = Player.create("Kicker", "K", "SF", 100)
    engine = Game_Engine([a, b], {"KC": [qb], "SF": [k]})
    team, _ = engine.roll_team()
    other = k if team == "KC" else qb
    with pytest.raises(ValueError):
        engine.make_pick(other, "K" if other is k else "QB")

def test_full_ai_draft_completes_with_no_duplicates():
    a, b = two_players()
    engine = Game_Engine([a, b], load_players_by_team())
    while not engine.is_complete():
        engine.make_ai_pick()
    picked = [p.id for part in (a, b) for p in part.roster.slots.values()]
    assert len(picked) == 18 == len(set(picked))
    standings = engine.standings()
    assert standings[0][1] >= standings[1][1]
