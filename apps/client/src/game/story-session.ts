import { type DungeonConfig, FOES, type MatchState, createDungeon } from '@bm/sim';
import { LocalSession } from './local-session.ts';
import type { Aimer, InputSource } from './session.ts';

/** Uma tentativa na dungeon. Roda como uma partida local, com um jogador só. */
export class StorySession extends LocalSession {
  readonly story = true;
  constructor(cfg: DungeonConfig, name: string, hero: InputSource) {
    const s = createDungeon(cfg);
    super({ map: s.map, mages: [s.mages[0].kind, s.mages[1].kind], seed: cfg.seed, names: [name, ''], viewer: 0, sources: [(a) => hero({ ...a, foe: nearest(s, a) }), () => ({ b: 0, a: 0, d: 0 })] }, s);
  }
}
/** A ajuda de mira olha para o inimigo de pé mais à frente e mais perto. */
function nearest(s: MatchState, { me, foe }: Aimer): Aimer['foe'] {
  const facing = (me.aim / 1024) * Math.PI * 2; let best = { ...foe, dead: false, ghost: true }, bd = Infinity;
  for (const sm of s.sums) {
    if (!sm.e || sm.hp <= 0 || sm.e.rise > 0) continue;
    const dx = sm.x - me.x, dy = sm.y - me.y, off = Math.abs(((Math.atan2(dy, dx) - facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI), d = Math.hypot(dx, dy) * (1 + off * 0.35) * (FOES[sm.s]!.boss ? 1.3 : 1);
    if (d < bd && d < 620) { bd = d; best = { ...foe, x: sm.x, y: sm.y, dead: false, ghost: false }; }
  }
  return best;
}
