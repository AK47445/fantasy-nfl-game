/* The 32 NFL teams as they appear in players_2024.csv (recent_team), with display names and colors:
   the logo tile, then the background and accent the whole site takes on when the team is rolled. */
(typeof window !== 'undefined' ? window : globalThis).FNG_TEAMS = {
  ARI: ['Arizona', 'Cardinals', '#97233F', '#97233F', '#FFB612'], ATL: ['Atlanta', 'Falcons', '#A71930', '#A71930', '#C3CACE'], BAL: ['Baltimore', 'Ravens', '#241773', '#241773', '#E0B04C'],
  BUF: ['Buffalo', 'Bills', '#00338D', '#00338D', '#FF8593'], CAR: ['Carolina', 'Panthers', '#0085CA', '#0085CA', '#4FC0F5'], CHI: ['Chicago', 'Bears', '#0B162A', '#0B162A', '#FF7A3D'],
  CIN: ['Cincinnati', 'Bengals', '#FB4F14', '#000000', '#FF6A2E'], CLE: ['Cleveland', 'Browns', '#311D00', '#311D00', '#FF6A2E'], DAL: ['Dallas', 'Cowboys', '#003594', '#003594', '#C3CACE'],
  DEN: ['Denver', 'Broncos', '#FB4F14', '#002244', '#FF7A3D'], DET: ['Detroit', 'Lions', '#0076B6', '#0076B6', '#C3CACE'], GB: ['Green Bay', 'Packers', '#203731', '#203731', '#FFB612'],
  HOU: ['Houston', 'Texans', '#03202F', '#03202F', '#FF7383'], IND: ['Indianapolis', 'Colts', '#002C5F', '#002C5F', '#DCE6F2'], JAX: ['Jacksonville', 'Jaguars', '#006778', '#006778', '#E0AE3A'],
  KC: ['Kansas City', 'Chiefs', '#E31837', '#E31837', '#FFB81C'], LA: ['Los Angeles', 'Rams', '#003594', '#003594', '#FFD100'], LAC: ['Los Angeles', 'Chargers', '#0080C6', '#0080C6', '#FFC20E'],
  LV: ['Las Vegas', 'Raiders', '#000000', '#000000', '#C4C9CC'], MIA: ['Miami', 'Dolphins', '#008E97', '#008E97', '#FF9550'], MIN: ['Minnesota', 'Vikings', '#4F2683', '#4F2683', '#FFC62F'],
  NE: ['New England', 'Patriots', '#002244', '#002244', '#FF7383'], NO: ['New Orleans', 'Saints', '#D3BC8D', '#101820', '#D3BC8D'], NYG: ['New York', 'Giants', '#0B2265', '#0B2265', '#FF7383'],
  NYJ: ['New York', 'Jets', '#125740', '#125740', '#E6F2EC'], PHI: ['Philadelphia', 'Eagles', '#004C54', '#004C54', '#C3CACE'], PIT: ['Pittsburgh', 'Steelers', '#FFB612', '#101820', '#FFB612'],
  SEA: ['Seattle', 'Seahawks', '#002244', '#002244', '#7FD63A'], SF: ['San Francisco', '49ers', '#AA0000', '#AA0000', '#DDBD7E'], TB: ['Tampa Bay', 'Buccaneers', '#D50A0A', '#D50A0A', '#FF9A3D'],
  TEN: ['Tennessee', 'Titans', '#4B92DB', '#0C2340', '#7DBBF5'], WAS: ['Washington', 'Commanders', '#5A1414', '#5A1414', '#FFB612']
};
if (typeof module !== 'undefined') module.exports = globalThis.FNG_TEAMS;
