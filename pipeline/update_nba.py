"""Builds the NBA side of Roll & Draft from ESPN box scores that sportsdataverse (hoopR) publishes on GitHub.

Writes:
  web/nba/players.js    this season: [name, pos, team, points, games, ESPN id, null, 1 if rookie]
  web/nba/statlines.js  this season's totals behind the points, keyed name|team: [games, pts, reb, ast, stl, blk, tov]
  web/nba/seasons.js    every finished season since 2001-02 (only rebuilt when a season is missing or with --seasons)

Fantasy points: points + 1.2 x rebounds + 1.5 x assists + 3 x steals + 3 x blocks - turnovers.
Seasons are named by the year they start in, so 2026 is the 2026-27 season (hoopR calls it 2027).
A player's team is the one he played his latest game for, so trades show up the next day.
"""
import json, os, re, sys, urllib.request
from datetime import date
import polars as pl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'web', 'nba')
CACHE = os.path.join(ROOT, 'pipeline', '.cache', 'nba')
URL = 'https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_player_boxscores/player_box_{}.parquet'
FIRST = 2002  # hoopR season, so 2001-02
TEAMS = {'ATL', 'BKN', 'BOS', 'CHA', 'CHI', 'CLE', 'DAL', 'DEN', 'DET', 'GS', 'HOU', 'IND', 'LAC', 'LAL', 'MEM',
         'MIA', 'MIL', 'MIN', 'NO', 'NY', 'OKC', 'ORL', 'PHI', 'PHX', 'POR', 'SA', 'SAC', 'TOR', 'UTAH', 'WSH'}
MOVED = {'NJ': 'BKN', 'SEA': 'OKC'}  # franchises count under their team today, like the NFL side does with the Rams
POS = {'PG': 'G', 'SG': 'G', 'SF': 'F', 'PF': 'F'}  # older seasons list five positions; the game uses guard, forward, center
KEEP = 260  # per finished season: everyone who mattered, without thousands of 10-day contracts


def fetch(season, fresh=False):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, 'player_box_%d.parquet' % season)
    if fresh or not os.path.exists(path):
        try:
            urllib.request.urlretrieve(URL.format(season), path)
        except Exception as e:
            print('no data for', season, e)
            return None
    return pl.read_parquet(path, columns=['season_type', 'game_date', 'athlete_id', 'athlete_display_name', 'athlete_position_abbreviation',
                                          'team_abbreviation', 'did_not_play', 'minutes', 'points', 'rebounds', 'assists', 'steals', 'blocks', 'turnovers'])


def season_table(d):
    d = (d.filter((pl.col('season_type') == 2) & ~pl.col('did_not_play').fill_null(False) & (pl.col('minutes').fill_null(0) > 0))
          .with_columns(pl.col('team_abbreviation').replace(MOVED).alias('team'),
                        pl.col('athlete_position_abbreviation').replace(POS).alias('athlete_position_abbreviation'))
          .filter(pl.col('team').is_in(list(TEAMS)))
          .with_columns([pl.col(c).fill_null(0) for c in ['points', 'rebounds', 'assists', 'steals', 'blocks', 'turnovers']])
          .sort('game_date'))
    return (d.group_by('athlete_id').agg(
        pl.col('athlete_display_name').last().alias('name'),
        pl.col('athlete_position_abbreviation').drop_nulls().mode().first().alias('pos'),
        pl.col('team').last(),
        pl.len().alias('games'),
        *[pl.col(c).sum() for c in ['points', 'rebounds', 'assists', 'steals', 'blocks', 'turnovers']],
        pl.col('game_date').max().alias('last'))
        .filter(pl.col('pos').is_in(['G', 'F', 'C']))
        .with_columns((pl.col('points') + 1.2 * pl.col('rebounds') + 1.5 * pl.col('assists') + 3 * pl.col('steals') + 3 * pl.col('blocks') - pl.col('turnovers')).round(1).alias('fp'))
        .sort('fp', descending=True))


def logos():
    """Team logos, saved next to the game once, as small webp files like the NFL ones (the team picture needs them on the same site)."""
    folder = os.path.join(OUT, 'logos')
    os.makedirs(folder, exist_ok=True)
    missing = [t for t in sorted(TEAMS) if not os.path.exists(os.path.join(folder, t + '.webp'))]
    if not missing:
        return
    from io import BytesIO
    from PIL import Image
    for t in missing:
        try:
            raw = urllib.request.urlopen('https://a.espncdn.com/i/teamlogos/nba/500/%s.png' % t.lower(), timeout=30).read()
            im = Image.open(BytesIO(raw)).convert('RGBA')
            im.thumbnail((256, 256))
            im.save(os.path.join(folder, t + '.webp'), 'WEBP', quality=90, method=6)
            print('logo', t)
        except Exception as e:
            print('no logo for', t, e)


def write_js(path, comment, assigns):
    with open(path, 'w') as f:
        f.write('/* ' + comment + ' */\n')
        for name, value in assigns:
            f.write('(typeof window!=="undefined"?window:globalThis).%s=%s;\n' % (name, json.dumps(value, separators=(',', ':'), ensure_ascii=False)))
        f.write('if(typeof module!=="undefined")module.exports=globalThis.%s;\n' % assigns[-1][0])


def current_season():
    t = date.today()
    return t.year + 1 if t.month >= 9 else t.year  # hoopR names a season by the year it ends


def main():
    os.makedirs(OUT, exist_ok=True)
    now = current_season()
    cur = fetch(now, fresh=True)
    if cur is None or cur.filter(pl.col('season_type') == 2).height == 0:
        now -= 1  # offseason: keep playing the season that just ended
        cur = fetch(now, fresh=True)
    table = season_table(cur)

    seasons_path = os.path.join(OUT, 'seasons.js')
    have = 0
    if os.path.exists(seasons_path):
        m = re.search(r'"through":(\d+)', open(seasons_path).read())
        have = int(m.group(1)) if m else 0
    rebuild = '--seasons' in sys.argv or have < now - 2  # the newest finished season is now-1 in hoopR, now-2 as a start year

    seen = set()  # who played before this season, for rookies
    if rebuild:
        people = {}
        for s in range(FIRST, now):
            d = fetch(s)
            if d is None:
                continue
            t = season_table(d).filter(pl.col('games') >= 5)
            for r in t.iter_rows(named=True):
                p = people.setdefault(r['athlete_id'], {'name': r['name'], 'rows': [], 'first': s})
                p['name'] = r['name']
            for r in t.head(KEEP).iter_rows(named=True):
                people[r['athlete_id']]['rows'].append([s - 1, r['pos'], r['team'], r['fp'], r['games']])
            print('season', s - 1, t.height)
        seen = set(people)
        out = [[p['name'], p['rows'], int(a), (p['first'] - 1) if p['first'] > FIRST else 0]
               for a, p in people.items() if p['rows']]
        out.sort(key=lambda x: (x[1][0][0], -x[1][0][3]))
        write_js(seasons_path, 'Generated by pipeline/update_nba.py. Fantasy points for every NBA season since 2001-02, named by the year it starts. [name, [[season, position, team, points, games], ...], ESPN id, rookie season]',
                 [('FNG_NBA_SEASONS_META', {'through': now - 2}), ('FNG_SEASONS', out)])
    else:
        for s in range(FIRST, now):
            d = fetch(s)
            if d is not None:
                seen.update(season_table(d).get_column('athlete_id').to_list())

    rows, lines = [], {}
    for r in table.iter_rows(named=True):
        row = [r['name'], r['pos'], r['team'], r['fp'], r['games'], int(r['athlete_id'])]
        if r['athlete_id'] not in seen:
            row += [None, 1]
        rows.append(row)
        lines[r['name'] + '|' + r['team']] = [r['games'], r['points'], r['rebounds'], r['assists'], r['steals'], r['blocks'], r['turnovers']]
    last = table.get_column('last').max()
    label = '%d-%s season through %s' % (now - 1, str(now)[2:], last.strftime('%b %-d'))
    meta = {'season': now - 1, 'rosterSeason': now - 1, 'throughWeek': 0, 'through': last.isoformat(), 'roster': last.strftime('%b %-d'),
            'updated': date.today().isoformat(), 'count': len(rows), 'source': 'ESPN box scores via sportsdataverse', 'label': label}
    write_js(os.path.join(OUT, 'players.js'), 'Generated by pipeline/update_nba.py. ' + label + '. [name, position, team, fantasy points, games, ESPN id for the photo], and rookies end in null, 1',
             [('FNG_DATA', meta), ('FNG_PLAYERS', rows)])
    write_js(os.path.join(OUT, 'statlines.js'), 'Generated by pipeline/update_nba.py: season totals behind each player\'s points, keyed name|team. [games, points, rebounds, assists, steals, blocks, turnovers]',
             [('FNG_LINES', lines)])
    print(label, len(rows), 'players')
    logos()


if __name__ == '__main__':
    main()
