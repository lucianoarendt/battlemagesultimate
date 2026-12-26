/** Joga a Cripta sozinho e mostra onde se perde vida: `npx tsx tools/dungeon.ts [reação em ticks] [erro de mira]`. */
import { playThrough } from '../packages/sim/test/autopilot.ts';
for (let i=1;i<=8;i++){ const r=playThrough(i*13,{lag:+(process.argv[2]??11),miss:+(process.argv[3]??.2)}); console.log(i, r.s.story!.over, r.stuck?'PRESO':'', Math.round(r.seconds)+'s', 'mortes', r.deaths.map(d=>d.room).join(','), JSON.stringify(r.lost), r.s.story!.rooms.join(''), Math.round(r.s.mages[0].x/32)+','+Math.round(r.s.mages[0].y/32), r.s.story!.relics.join('+')); }
