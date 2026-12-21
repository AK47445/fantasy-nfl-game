"""
Terminal demo: you vs. one AI. Run from backend/ with: python -m app.domain.play_game
"""
from app.domain.game_engine import Game_Engine
from app.domain.loader import load_players_by_team
from app.domain.participant import Participant

def ask_pick(engine: Game_Engine) -> None:
    team, options = engine.roll_team()
    roster = engine.current_participant().roster
    choices = [(p, s) for p in options for s in roster.eligible_slots_for(p)]
    print(f"\nYou rolled {team}:")
    for i, (p, s) in enumerate(choices, 1):
        print(f"  {i}. {p.name} ({p.position.value}, {p.fantasy_points:.1f} pts) -> {s}")
    while True:
        answer = input("Pick a number: ").strip()
        if answer.isdigit() and 1 <= int(answer) <= len(choices):
            engine.make_pick(*choices[int(answer) - 1])
            return
        print("Not a valid choice, try again.")

def main() -> None:
    you = Participant(id="you", name="You", is_ai=False)
    cpu = Participant(id="cpu", name="CPU", is_ai=True)
    engine = Game_Engine(participants=[you, cpu], players_by_team=load_players_by_team())
    while not engine.is_complete():
        who = engine.current_participant()
        if who.is_ai:
            player, slot = engine.make_ai_pick()
            print(f"\n{who.name} rolled {player.team} and took {player.name} at {slot}")
        else:
            ask_pick(engine)
    print("\nFinal standings:")
    for rank, (p, points) in enumerate(engine.standings(), 1):
        print(f"  {rank}. {p.name}: {points:.1f} pts")
        for slot, player in p.roster.slots.items():
            print(f"       {slot:<4} {player.name} ({player.team})")

if __name__ == "__main__":
    main()
