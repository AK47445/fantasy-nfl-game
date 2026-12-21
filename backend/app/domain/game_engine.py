import random
from dataclasses import dataclass, field
from app.domain.participant import Participant
from app.domain.player import Player
from app.domain.roster import STARTING_SLOTS

def build_turn_order(participants: list[Participant], shuffle: bool = True) -> list[Participant]:
    """
    Snake draft order for a full draft: one entry per pick.
    Round 1 goes A, B, C; round 2 goes C, B, A; and so on.

    Args:
        participants: Everyone in the game
        shuffle: Randomize who picks first

    Returns:
        A list of len(participants) * roster size entries, the participant making each pick
    """
    order = list(participants)
    if shuffle:
        random.shuffle(order)
    picks: list[Participant] = []
    for round_number in range(len(STARTING_SLOTS)):
        picks.extend(order if round_number % 2 == 0 else reversed(order))
    return picks

@dataclass
class Game_Engine:
    participants: list[Participant]
    players_by_team: dict[str, list[Player]]
    drafted_player_ids: set[str] = field(default_factory=set)
    pick_order: list[Participant] = field(default_factory=list)
    pick_number: int = 0
    rolled_team: str | None = None

    def __post_init__(self) -> None:
        if not self.pick_order:
            self.pick_order = build_turn_order(self.participants)

    def current_participant(self) -> Participant:
        return self.pick_order[self.pick_number]

    def options_for(self, team_name: str) -> list[Player]:
        """Undrafted players on this team who fit an open slot of the current participant."""
        roster = self.current_participant().roster
        return [
            p for p in self.players_by_team[team_name]
            if p.id not in self.drafted_player_ids and roster.eligible_slots_for(p)
        ]

    def roll_team(self) -> tuple[str, list[Player]]:
        """
        Roll an NFL team for the current participant. Teams with nobody
        who fits an open slot are skipped (the same as re-rolling).

        Raises:
            ValueError: if the draft is over or no team has a usable player
        """
        if self.is_complete():
            raise ValueError("The draft is complete")
        usable = [team for team in self.players_by_team if self.options_for(team)]
        if not usable:
            raise ValueError("No team has an undrafted player for an open slot")
        self.rolled_team = random.choice(usable)
        return self.rolled_team, self.options_for(self.rolled_team)

    def make_pick(self, player: Player, slot: str) -> None:
        if self.rolled_team is None:
            raise ValueError("Roll a team before picking")
        if player.team != self.rolled_team:
            raise ValueError(f"{player.name} is not on the rolled team ({self.rolled_team})")
        if player.id in self.drafted_player_ids:
            raise ValueError(f"{player.name} has already been drafted")
        self.current_participant().roster.assign(player, slot)
        self.drafted_player_ids.add(player.id)
        self.advance_turn()

    def make_ai_pick(self) -> tuple[Player, str]:
        """Roll, then take the highest-scoring option into its first open slot."""
        _, options = self.roll_team()
        player = max(options, key=lambda p: p.fantasy_points)
        slot = self.current_participant().roster.eligible_slots_for(player)[0]
        self.make_pick(player, slot)
        return player, slot

    def advance_turn(self) -> None:
        self.rolled_team = None
        if not self.is_complete():
            self.pick_number += 1

    def is_complete(self) -> bool:
        return all(p.roster.is_full() for p in self.participants)

    def standings(self) -> list[tuple[Participant, float]]:
        results = [(p, p.roster.total_points()) for p in self.participants]
        return sorted(results, key=lambda pair: pair[1], reverse=True)
