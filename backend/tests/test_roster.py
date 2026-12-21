import pytest
from app.domain.player import Player
from app.domain.roster import Roster

def make(name, pos, pts=10.0, team="KC"):
    return Player.create(name, pos, team, pts)

def test_rb_eligible_slots_shrink_as_filled():
    roster = Roster()
    rb = make("Rb One", "RB")
    assert roster.eligible_slots_for(rb) == ["RB1", "RB2", "FLEX"]
    roster.assign(rb, "RB1")
    assert roster.eligible_slots_for(make("Rb Two", "RB")) == ["RB2", "FLEX"]

def test_assign_rejects_wrong_or_filled_slot():
    roster = Roster()
    with pytest.raises(ValueError):
        roster.assign(make("Qb", "QB"), "K")
    roster.assign(make("Qb", "QB"), "QB")
    with pytest.raises(ValueError):
        roster.assign(make("Qb Two", "QB"), "QB")
    with pytest.raises(ValueError):
        roster.assign(make("Qb Two", "QB"), "NOPE")

def test_full_roster_and_total_points():
    roster = Roster()
    picks = [("QB", "QB"), ("RB", "RB1"), ("RB", "RB2"), ("WR", "WR1"), ("WR", "WR2"),
             ("TE", "TE"), ("WR", "FLEX"), ("DST", "DST"), ("K", "K")]
    for i, (pos, slot) in enumerate(picks):
        assert not roster.is_full()
        roster.assign(make(f"P{i}", pos, pts=i), slot)
    assert roster.is_full()
    assert roster.total_points() == sum(range(9))
