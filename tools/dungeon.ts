/** Joga uma dungeon sozinho e mostra onde se perde vida: `npx tsx tools/dungeon.ts [reação em ticks] [erro de mira] [cripta|floresta|…|gramado] [partidas]`. */
import type { DungeonId } from '@bm/sim';
import { playThrough } from '../packages/sim/test/autopilot.ts';

const [, , lag = '11', miss = '.2', dungeon = 'cripta', games = '8'] = process.argv;
for (let i = 1; i <= Number(games); i++) {
  const r = playThrough(i * 13, { dungeon: dungeon as DungeonId, lag: Number(lag), miss: Number(miss), lawn: { skip: i % 2 ? 'ensaio' : 'galeria' } }), st = r.s.story!;
  console.log(i, st.over, r.stuck ? 'PRESO' : '', `${Math.round(r.seconds)}s`, 'mortes', r.deaths.map((d) => d.room).join(','), JSON.stringify(r.lost), st.rooms.join(''), st.relics.join('+'));
}
