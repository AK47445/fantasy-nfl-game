# Roll & Draft · Fantasy NFL Game

A turn-based fantasy football roster-building game. Each turn, a random NFL
team is "rolled" and the active player drafts one player from that team's
roster into an open fantasy slot (QB, RB1, RB2, WR1, WR2, TE, FLEX, D/ST, K).
Highest total fantasy points wins.

**Play it:** [ayank.org/roll-and-draft](https://ayank.org/roll-and-draft)

## Made by
- **[Arjit Nayak](https://arjitnayak.com/)** ([GitHub](https://github.com/arjitnayak)) — came up with the game, wrote the rules, explored the 2024 data and built the original Python engine and tests ([original repo](https://github.com/arjitnayak/fantasy-nfl-game))
- **[Ayan Khan](https://github.com/AK47445)** — web version, hosting, and the data pipeline

## Project structure
- `index.html`, `web/` — the browser game (lobby, roll, draft board, results). No build step.
  - `web/engine.js` — the game engine, ported from `backend/app/domain`
  - `web/players.js` — 2024 player data, same as `backend/app/data/players_2024.csv`
  - `web/logos/` — one cut-out team logo per team code, made from the drawings in the npm packages [react-native-nfl-logos](https://www.npmjs.com/package/react-native-nfl-logos) and [react-nfl-logos](https://www.npmjs.com/package/react-nfl-logos) (Ravens)
  - `web/scenes.js`, `web/props/` — the roll animation for each team, with pictures from [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT)
  - `web/nba/scenes.js` — the NBA teams' roll animations and their sounds, drawn by the same code and pictures
  - `web/music.js` — all the music and sound: a theme song for each sport and four more to choose from (`web/songs.js` is the picker, the note button next to the sound button), sound effects and then a short tune for each team's animation, and the results countdown. The browser plays it from notes in the code; only the animals, the Saints door, the Giants stomp and the Titans fist are recordings (`web/animals.js`, with sources and licenses in `web/animals.txt`). The speaker button or M turns it off.
  - `web/share.js` — draws a team and its grade as a picture. **Share team** on the results screen opens it, to send or save. **Share** on the weekly league's scores page does the same with your team's points so far, plus a link to the game.
  - The results screen loads player photos from ESPN. For players ESPN has no picture of, `pipeline/data/photos.csv` says where to look: NFL.com, Wikipedia (with the author and license, credited under the results), or nowhere, in which case the game draws a card with their initials in team colors.
  - `web/profile.js` — the icons, titles and bad-word check for player profiles
  - `web/tests/engine.test.js` — engine tests (`node web/tests/engine.test.js`)
- `backend/app/domain/` — core game logic in Python (players, rosters, turn engine)
- `backend/app/api/` — FastAPI routes (planned)
- `backend/app/db/` — persistence layer (planned)
- `notebooks/` — data exploration

## Status
The rules are done and the web game is playable. See [PLAN.md](PLAN.md) for what's left and who's doing it.

## Run it locally
```bash
python3 -m http.server 8000     # open http://localhost:8000
open http://localhost:8000/?animations   # play any team's roll animation, with its music (add &sport=nba for the NBA teams)
open http://localhost:8000/?colors       # see the lobby and draft in any team's colors
node web/tests/engine.test.js
cd backend && pytest
```

## Opening screen

Browsers block sound until the first tap, so the game opens on a "Tap to play" screen, and that tap starts the music. The `?animations` and `?colors` pages skip it.

## Making a pick

After a roll, each player's card has a button for every open spot they fit. Tapping one swaps that player's buttons for **Draft at RB1** and an ✕ to cancel, and nobody is drafted until you tap Draft. Tapping another player changes your mind. Both ignore taps for their first half second, so a double tap can't confirm. Typed names and the random player button ask in a bar under the list, and steals ask too. Your roster stays in view with each player's points, above the list on a phone and beside it on a wider screen. Only the list scrolls. Tapping an open spot in your roster lists only the players who fit it. The card after your pick shows your team total before and after, and how the pick compares with the next-best player for that spot. With points hidden, the card leaves both out.

**Show hints** in the lobby marks the best player for each open spot. It's off by default, because it gives away hidden points.

## Pick timer

Every human pick has 30 seconds, counted from when the roll animation ends. The lobby can change that to 60 seconds or off. It stops while the game is off screen or How to play is open. At zero, the game drafts the player you had chosen but not confirmed. If there isn't one, it drafts a random one of the team's better players.

## Main menu

`web/home.js` builds it. A team rolls by itself at the top and shows its three best players; tap the logo to roll again. Under it: Draft your team (CPU level and Hard mode are behind Options, which also says what isn't set the normal way), friends, the daily challenge with its countdown, your streak and today's top score, and the weekly league. Players and Settings open the same sheet, but only ever show one of the two. `web/live.js` shows the day's real games with logos to swipe through, the full schedule in a pop-up when one is tapped, and the top performers while games are on. It comes from ESPN's public scoreboard and hides itself when there's nothing.

There are 20 badges, shared by both sports (`BADGES` in `web/app.js`). They're kept on the device and in the player's own account (`users/{uid}.badges`), and people who played before badges existed get the ones their stats already prove.

## Profiles

Sign in and tap your name at the top to see your card, stats, best team and badges. Best team is the highest-scoring team you've drafted in Hard mode, on your own against CPUs or in an online room, one for each sport (`stats.hardTop`, with who you played in `vs` and the seasons it used in `era`; `stats.top` is from before only Hard mode counted, and isn't shown). **Edit profile** changes your player name, icon, favorite team (one for each sport) and title. The player name is the username from Friends (`usernames/{name}`), so no two players can have the same one, whatever the capitals. Everyone who signs in is asked to pick one, and daily scores wait on the phone until they do. Guests in online rooms can't use a name a player holds, or one already in that room. 16 of the icons are drawn for the game (`DRAWN` in `web/profile.js`), and some of those wear the favorite team's colors. Each badge unlocks a title, and some unlock an icon, ring or card style too (`EARN` in `web/profile.js`). The Legend title takes the first ten badges and GOAT takes all of them, so new badges go at the end of `BADGES`. The rest of the look is a ring around the icon, a card style, up to three badges to show off, and a walk-in line said with the team animation; other players see these in online rooms (and the ring on the results), but not on the leaderboards. The look is saved on the device and in `users/{uid}.look`, and the newer one wins.

Others see it in online rooms, on the results and on the daily leaderboard. When someone walks into a room, their favorite team's animation plays for everyone there; a tap skips it. A leaderboard row has no field for an icon or team, so they travel in its `photo` text (`pack` and `row` in `web/profile.js`), which needs no change to the database rules. A score can't be changed once posted, so a new look shows from the next daily on.

`web/profile.js` also blocks bad words, both when a name is typed and when someone else's is shown. Test: `node web/tests/profile.test.js`.

## Notifications

Friend invites and streak reminders, even with the game closed. `web/notify.js` is the switch, `api/push.js` sends invites and `api/remind.js` sends reminders, called once an hour by Vercel (`crons` in `vercel.json`: one entry per hour, because the free plan runs each entry once a day). GitHub's schedule was tried first but skipped most runs. They need one setting in Vercel: `PUSH_SECRET`, 32 or more random characters, for Production. Until it's there the button stays hidden. If it ever changes, update the fingerprint under `robots` in `firestore.rules` too, with and without a `=` at the end:

`PUSH_SECRET=... node -e 'const k=require("./api/_push.js").keys();console.log(require("crypto").createHash("sha256").update(k.robot).digest("base64url"))'`

## Leaving a draft

**Leave** in the draft bar asks once, then goes to the main menu. A normal draft is saved and waits there under Resume draft (`web/resume.js`). A weekly league draft is saved too, and tapping Weekly league goes back to it. Daily and online drafts aren't saved.

In an online draft, the others hear about it when someone leaves, closes the game or loses their connection (`rooms/{code}/here`), and can let the CPU make that person's picks until they're back.

While someone else is picking, a switch goes between that player's screen (their team, their options and which spots each one fits) and **If I got this team**: who you could take from the team they rolled, going by your own open spots. Online it also follows them when they filter by a spot or show the whole list. That's sent as extra `look` documents in `rooms/{code}/moves`, which nothing drafts from, so it needs no rule change. It shows only what the settings let everyone see (no points in Hard mode, no list when drafting by name or in Hard mode). There's no switch for Fast CPUs or when several people share one device.

## Friends

Sign in with Google, pick a username, and add people by username, by sharing a link (`?add=name`), or from the room you're playing in. Tap Invite next to a friend to open a room and send them an invite, which shows up at the top of their game. Tap a friend's icon for their profile, with Invite, Favorite and Unfriend, or double-tap it to invite them. Favorites wear a star on their icon and come first everywhere friends are listed, and are kept in the player's own `users/{uid}.favs`. The profile also shows their stats, best team and badges, from a copy in `cards/{uid}` that only friends can read; until those rules are published it leaves them out. Every online draft you both finish counts toward your record against each other and toward who's the king (most wins among you and your friends), and the daily leaderboard has a Friends tab. Players can add a profile picture, shrunk to a small square on their phone and shown only to friends. If they picked an icon, that shows instead, with its ring: it's saved in the public profile as `look` (`tag` and `tagFace` in `web/profile.js`). Until the rules that allow `look` are published, friends see the picture or first letter as before. During an online draft anyone can tap an emoji reaction (`web/reactions.js`). The rest is in `web/friends.js`, with the database rules in `firestore.rules`. **Those rules have to be published in the Firebase console** (Firestore > Rules); until then the game keeps Friends hidden.

## Hard mode

Hides every stat until the draft is over: points, games played, stat lines, hints and what the CPU was thinking. There's no player list either: it always drafts by name (`byName` in `index.html`), whatever the Draft by name switch says, and that choice comes back when Hard mode is off. Suggested names go by the alphabet, since career points order would be a hint. It also fixes the CPUs at Hard, the timer at 30 seconds, re-rolls at one and the order at snake (`HARD` and `rules` in `index.html`), and your own choices come back the same way. Beat my draft links still have no re-rolls. It's one switch on the main menu (`setup.hard`), works in both sports and with every other setting, and in an online room the host sets it for everyone. The daily challenge and the weekly league never use it.

## Draft by name

A lobby switch that hides the player list. It works like the answer box in Football Krillion. After a roll you type at least 3 letters of a first or last name and up to five matching names appear. Tapping one, or pressing Enter for the marked one, enters it. The names come from every team in the chosen years, so you still have to know who played where. A right player is drafted once you confirm, at their best season that's left and in the first open spot they fit, with FLEX last. A wrong one shakes, says why, clears the box and costs nothing but time. No points show until the pick is made. If you can't think of anyone, a button drafts a random one of the team's better players.

## Beat my draft, steals, themes, rivalries and clips

- **Beat my draft** (`web/beat.js`): `challenges/{id}` keeps one person's rolls, team, settings and who was already taken. A friend plays the same rolls; the other team joins at the end for the showdown. First scores go in `challenges/{id}/tries`. A link leaves the menu 24 hours after anyone last played it, but keeps working.
- **What if**: `whatIf` in `web/engine.js` finds the one swap on someone's own rolls that would have gained the most.
- **Steals**: `canSteal` and `stealPick` in the engine, online drafts only, on unless the host turns them off. A stolen pick stays in the log marked `void`.
- **Themed days** (`web/themes.js`): one per weekday, worked out from the date. The Settings button at the bottom left of the poster opens their own settings (`rnd-theme-setup`), kept apart from the normal ones.
- **Rivalry page** (`web/rivals.js`): built from `friendships/{pair}/games`.
- **Clips** (`web/clip.js`): drawn on a canvas and recorded on the phone. Nothing is uploaded.

## Game modes

The lobby has four, and each works with any choice of years:

- **Classic**: anyone can be drafted.
- **Rookie gamble**: only players in their first NFL year, plus every defense. nflverse says who was a rookie when.
- **All stars**: only each season's top 12 scorers at a position, or top 24 at RB and WR. This goes by points, not Pro Bowls.
- **One per team**: you never roll the same team twice.

Rookie gamble and All stars can run short of a position (some seasons had two rookie kickers), so the lobby says when there are too many people for the years picked.

## Daily challenge

A 9-pick game on your own. The date picks a finished season and 9 different teams, so everyone gets the same rolls that day without a server. It always uses Draft by name and a 30-second timer that keeps running off screen, whatever the lobby settings are. The first finished try is saved in the browser, and there's no playing it again that day. The score lives only on that device, so there's no shared leaderboard.

## Past years

The lobby has three choices: this season, any years you pick from 1999 on (with 2000s, 2010s and 2020s shortcuts), or all time.

- With past years, every season is its own pick (1999 Kurt Warner and 2000 Kurt Warner are two players), on the team they played most games for that year.
- The season being played is one of the years too, using the same live rosters and points as This season.
- Everyone who scored can be drafted. A roll shows the best few at each position first, with a button for the rest.
- `pipeline/build_seasons.py` writes `web/data/seasons.js` and `backend/app/data/seasons.csv`. Run it once a year, after the regular season.
- nflverse is missing three games from 1999 and 2000. Their stats were added by hand from published box scores; see [pipeline/data](pipeline/data/README.md).

## Live player data

The game drafts from current NFL rosters, refreshed every day.

- `.github/workflows/update-players.yml` runs every morning (about 6 AM Eastern) and can be run by hand from the Actions tab.
- It calls `pipeline/update_players.py`, which pulls rosters and stats from [nflverse](https://github.com/nflverse) with `nflreadpy`, then writes `web/players.js` (for the site) and `backend/app/data/players_current.csv` (for the Python engine).
- A player's team is his team on the latest weekly roster, so trades, signings and cuts show up the next day. Someone his team's newest roster doesn't list is out, even if no cut was recorded. Only players on an active roster can be drafted (injured reserve, practice squad, cut and free agents drop out).
- Points are season-to-date PPR, counting every team he played for. Kickers: FG under 40 yds = 3, 40–49 = 4, 50+ = 5, PAT = 1, misses −1. D/ST: sack 1, INT 2, fumble recovery 2, safety 2, blocked kick 2, TD 6, plus points-allowed tiers (0 = 10 down to 35+ = −4).
- In the offseason it keeps last season's points but uses the newest rosters, so free-agent moves still count.
- If something looks wrong it keeps yesterday's file instead of publishing it. The 2024 file lives in `web/data/players_2024.js` for the tests.

## Accounts, online play and the extras

These live in their own files and only talk to the game through `window.RND` (the end of the main script in `index.html`), so the game still plays if any of them fails to load.

- **`web/app.js`** – Google sign-in (optional), your stats (drafts, wins, best score, best grade, daily streak) saved on the device and synced to your account, the daily leaderboard, the *Share result* text after every draft, the CPU skill setting, tap-a-player stat lines, and installing the game as an app.
- **`web/online.js`** – online rooms. The host starts a room and sends the link or 4-letter code; everyone drafts on their own phone. The host's random seed makes every phone build the same game, so only each person's own roll, re-roll and pick are sent (`rooms/{code}/moves`). A refresh replays the moves so far. If someone wanders off for a minute, the host gets a button to pick for them; if it's the host who's gone, everyone else gets it. A room won't start with settings that can't seat everyone.
- **`web/weekly.js`** – the weekly league: draft from the teams that haven't kicked off yet this week (numbers are points a game), then follow live scores from ESPN's public box scores. It's just you, with a 30-second timer, whatever the lobby settings are. You get one draft a week on each device, and one per account once you sign in: after it, Weekly league opens your team until ESPN moves to the next week. Teams that kick off while you're away from an unfinished draft can't be rolled when you come back, and if too few are left the CPU logic picks the rest. Your players show under the button on the main menu, with their points so far.
- **The weekly leaderboard** – signed in and with a player name, your picks go to `weekly/{week}/teams/{uid}` once and can't change. No points are stored: whoever opens the leaderboard works them out from the same box scores, so they move for people who aren't online. A player doesn't count if his game was more than an hour old when the team was posted. **Friends** shows just you and the people you've added, and **Everyone** shows the rest.
- **Weekly results** – once every game is final, the same page shows who won, the place you finished in and the final standings. When a new week starts, the old one stays on the main menu for two weeks as "results are in". Nothing is saved for this: the scores are worked out again from ESPN's box scores for that week.
- **Weekly challenges** – tap anyone on the weekly leaderboard to see their team next to yours, spot by spot. **Challenge** on a friend sends a link (`?wk=<week>&vs=<your id>`). Whoever opens it gets your team as their opponent for the week, and drafts one first if they haven't. Each phone keeps its own opponent, so this needs no database rules. Test for all of the weekly math: `node web/tests/weekly.test.js`.
- **Weekly in NBA mode** – weeks run Monday to Sunday. Teams play two to four times a week, so each pick counts for one game: the team's next one when the draft ends (its ESPN game id is saved with the pick). The team, the unfinished draft and the leaderboard are all separate from football's. The leaderboard's week is `<year>-4-<week of the year>`, which fits the same database rules.
- **Engine** – 0 to 3 re-rolls per person per game, set in Settings (always none in the daily challenge and one in the weekly league), and CPU skill: easy sometimes settles for one of the next best, normal takes the top scorer, hard takes whoever is furthest above what's typically left at that position.
- **`sw.js`** and `site.webmanifest` – the installable app; it always tries the network first, so updates show right away.
- **`web/data/statlines.js`** – season stat lines, written by the daily pipeline next to `players.js`.

Firebase project: **roll-and-draft** (Google and guest sign-in, Firestore). The database rules are in `firestore.rules`; paste them into Firestore → Rules after changing them. The web config in `app.js` is meant to be public: the rules are what protect the data.
