# Games nflverse is missing

nflverse has no stats for three regular-season games since 1999. Their numbers were
typed in from published box scores, and `build_seasons.py` adds them to the season totals.

| Game | Score | Sources |
|---|---|---|
| 1999 week 1, Ravens at Rams | 10-27 | [Pro-Football-Reference](https://www.pro-football-reference.com/boxscores/199909120ram.htm), [ESPN](https://www.espn.com/nfl/1999/990912/boxscore/balstl.html) |
| 2000 week 3, Chargers at Chiefs | 10-42 | [Pro Football Archives](https://www.profootballarchives.com/nflboxscores2/2000nfl039.html), [ESPN](https://africa.espn.com/nfl/2000/20000917/boxscore/sdgkan.html) |
| 2000 week 6, Bills at Dolphins | 13-22 | [Pro-Football-Reference](https://www.pro-football-reference.com/boxscores/200010080mia.htm), [ESPN](https://africa.espn.com/nfl/2000/20001008/boxscore/bufmia.html) |

`missing_player_games.csv` and `missing_team_games.csv` use nflverse's column and team
names (so the Rams are LA and the Chargers are LAC).

Where the sources disagree:

- **Kurt Warner, 1999:** Pro-Football-Reference says 309 passing yards, ESPN says 316. Roland
  Williams' receiving yards (10 or 17) are the same 7-yard gap. We use 309 and 10: the
  Rams' receivers then add up to 309, and Warner's season comes to 4,353 yards.
- **Chiefs sacks, 2000:** ESPN's player list shows 5, but its team total and
  Pro Football Archives both say 6. We use 6.

Not stated: neither source for Bills at Dolphins mentions blocked kicks, so there are none in the file.

# Players ESPN has no photo of

`photos.csv` lists them, best season first, with where their photo comes from instead: `nfl` (NFL.com),
`wikipedia` (matched by Pro-Football-Reference id, then checked by eye, with the author and license) or `none`.
To give someone a photo, change their row and run `build_seasons.py`.
