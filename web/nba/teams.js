/* The 30 NBA teams as ESPN writes them, with display names and colors, the same shape as web/teams.js:
   [city, name, logo tile, the background the site takes on when the team is rolled, accent]. */
(typeof window !== 'undefined' ? window : globalThis).FNG_TEAMS = {
  ATL: ['Atlanta', 'Hawks', '#C8102E', '#C8102E', '#FDB927'], BKN: ['Brooklyn', 'Nets', '#000000', '#000000', '#C4CED4'], BOS: ['Boston', 'Celtics', '#007A33', '#007A33', '#E8D7A6'],
  CHA: ['Charlotte', 'Hornets', '#1D1160', '#1D1160', '#00C2D1'], CHI: ['Chicago', 'Bulls', '#CE1141', '#CE1141', '#F2F2F2'], CLE: ['Cleveland', 'Cavaliers', '#860038', '#860038', '#FDBB30'],
  DAL: ['Dallas', 'Mavericks', '#00538C', '#00538C', '#B8C4CA'], DEN: ['Denver', 'Nuggets', '#0E2240', '#0E2240', '#FEC524'], DET: ['Detroit', 'Pistons', '#C8102E', '#1D428A', '#FF6B7D'],
  GS: ['Golden State', 'Warriors', '#1D428A', '#1D428A', '#FFC72C'], HOU: ['Houston', 'Rockets', '#CE1141', '#CE1141', '#D5D7D9'], IND: ['Indiana', 'Pacers', '#002D62', '#002D62', '#FDBB30'],
  LAC: ['LA', 'Clippers', '#C8102E', '#1D428A', '#FF7383'], LAL: ['Los Angeles', 'Lakers', '#552583', '#552583', '#FDB927'], MEM: ['Memphis', 'Grizzlies', '#5D76A9', '#12173F', '#8FA8D9'],
  MIA: ['Miami', 'Heat', '#98002E', '#98002E', '#F9A01B'], MIL: ['Milwaukee', 'Bucks', '#00471B', '#00471B', '#EEE1C6'], MIN: ['Minnesota', 'Timberwolves', '#0C2340', '#0C2340', '#78BE20'],
  NO: ['New Orleans', 'Pelicans', '#0C2340', '#0C2340', '#C8A86B'], NY: ['New York', 'Knicks', '#006BB6', '#006BB6', '#F58426'], OKC: ['Oklahoma City', 'Thunder', '#007AC1', '#007AC1', '#FF8A57'],
  ORL: ['Orlando', 'Magic', '#0077C0', '#0077C0', '#C4CED4'], PHI: ['Philadelphia', '76ers', '#006BB6', '#006BB6', '#FF6B7D'], PHX: ['Phoenix', 'Suns', '#1D1160', '#1D1160', '#E56020'],
  POR: ['Portland', 'Trail Blazers', '#E03A3E', '#000000', '#FF6B6E'], SAC: ['Sacramento', 'Kings', '#5A2D81', '#5A2D81', '#C4CED4'], SA: ['San Antonio', 'Spurs', '#000000', '#000000', '#C4CED4'],
  TOR: ['Toronto', 'Raptors', '#CE1141', '#CE1141', '#D5D7D9'], UTAH: ['Utah', 'Jazz', '#002B5C', '#002B5C', '#F9A01B'], WSH: ['Washington', 'Wizards', '#002B5C', '#002B5C', '#FF6B7D']
};
if (typeof module !== 'undefined') module.exports = globalThis.FNG_TEAMS;
