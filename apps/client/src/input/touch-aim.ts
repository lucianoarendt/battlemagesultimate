import { Btn, type Input, MAGES, TICK_RATE, angleDiff, clamp, radToAim } from '@bm/sim';
import { type Aimer, sighted } from '../game/session.ts';
import { RANGE, padAim } from './pad-aim.ts';

/** O que os dedos dizem num tick. `aim` só existe quando alguém arrasta; toque seco não aponta para lugar nenhum. */
export interface TouchRead { b: number; move: number | null; aim: { angle: number; mag: number } | null }
/** `lead`: quanto a mira se adianta a quem está andando, de 0 (atira onde ele está) a 1 (onde ele vai estar). */
export interface TouchHelp { assist: boolean; lead: number }

const SLOTS = [Btn.Basic, Btn.Skill1, Btn.Skill2, Btn.Move, Btn.Ult] as const;
const ATTACKS = Btn.Basic | Btn.Skill1 | Btn.Skill2 | Btn.Ult;
/** Ticks que a mira fica onde estava depois de atacar, antes de voltar a seguir o passo. */
const STAY = 12;
/** Arrastar escolhe o alvo: ele só precisa estar mais ou menos para esse lado. O ataque básico segura mais aberto; uma magia arrastada é mais de quem arrasta. */
const WIDE = 0.7, NARROW = 0.35;
/** Passo, em pixels por tick, acima do qual é salto ou outro alvo, e não alguém andando. */
const JUMP = 14, EASE = 0.3, MAX_LEAD = 0.9;

/** Segundos entre apertar e a magia chegar em alguém a essa distância. */
function flight(me: Aimer['me'], slot: number, dist: number): number {
  const ab = MAGES[me.kind].abilities[slot]!, e = ab.effects.find((x) => x.type === 'projectile' || x.type === 'zone');
  return ab.windup + (e?.type === 'projectile' ? dist / e.speed : e?.type === 'zone' ? e.delay : 0);
}

/** Numa sala cheia, o inimigo para quem se aponta; entre vizinhos, o mais perto. */
const pointed = ({ me }: Aimer, crowd: NonNullable<Aimer['crowd']>, angle: number): { x: number; y: number } => {
  const cost = (t: { x: number; y: number }): number => Math.abs(angleDiff(Math.atan2(t.y - me.y, t.x - me.x), angle)) + Math.hypot(t.x - me.x, t.y - me.y) / 1200;
  return crowd.reduce((best, t) => (cost(t) < cost(best) ? t : best));
};

/**
 * Mira do toque. Toque seco mira sozinho em quem está à vista; arrastar escolhe a direção, e gruda em quem estiver por ali.
 * Sem atacar, a mira segue o passo, e a mobilidade vai para onde se anda.
 */
export function touchAim(start: number): (r: TouchRead, a: Aimer, help: TouchHelp) => Input {
  const drag = padAim(start);
  let angle = start, dist = 180, auto = false, stay = 0, slot = 0, seen: { x: number; y: number } | null = null, vx = 0, vy = 0;
  /** Acompanha o passo do alvo pela posição: serve para mago, minion e chefe. */
  const watch = (t: { x: number; y: number } | null): void => {
    const dx = t && seen ? t.x - seen.x : 0, dy = t && seen ? t.y - seen.y : 0, same = !!t && !!seen && Math.hypot(dx, dy) < JUMP;
    vx = same ? vx + (dx - vx) * EASE : 0; vy = same ? vy + (dy - vy) * EASE : 0; seen = t && { x: t.x, y: t.y };
  };
  const at = (foe: { x: number; y: number }, { me }: Aimer, lead: number): { angle: number; dist: number } => {
    const k = Math.min(MAX_LEAD, flight(me, slot, Math.hypot(foe.x - me.x, foe.y - me.y))) * TICK_RATE * lead, x = foe.x + vx * k - me.x, y = foe.y + vy * k - me.y;
    return { angle: Math.atan2(y, x), dist: Math.hypot(x, y) };
  };
  return (r, a, { assist, lead }) => {
    const pressed = SLOTS.findLastIndex((bit) => r.b & bit & ATTACKS); if (pressed >= 0) slot = pressed; else if (a.me.cast) ({ slot } = a.me.cast);
    const foe = r.aim && a.crowd?.length ? pointed(a, a.crowd, r.aim.angle) : sighted(a, r.aim?.angle ?? angle); watch(foe);
    const out = (): Input => ({ b: r.b, a: radToAim(angle), d: Math.round(clamp(dist, 0, 640)) });
    if (r.aim) {
      const i = drag({ b: r.b, move: null, aim: r.aim, lock: false, hasAim: true }, a, assist), basic = slot === 0;
      auto = false; stay = STAY; angle = r.aim.angle; dist = i.d;
      const to = foe && assist ? at(foe, a, lead) : null;
      if (to && Math.abs(angleDiff(to.angle, angle)) < (basic ? WIDE : NARROW)) { ({ angle } = to); if (basic || r.aim.mag >= 0.92) dist = Math.min(to.dist, RANGE * 1.5); }
      return out();
    }
    if (r.b & ATTACKS) { auto = true; stay = STAY; }
    else if (r.b & Btn.Move && r.move !== null) { auto = false; stay = 0; angle = r.move; dist = 180; }
    else if (a.me.cast) { /* a magia ainda vai sair: a mira espera por ela */ }
    else if (stay > 0) stay--;
    else { auto = false; if (r.move !== null) { angle = r.move; dist = 180; } }
    if (auto && foe) ({ angle, dist } = at(foe, a, assist ? lead : 0));
    return out();
  };
}
