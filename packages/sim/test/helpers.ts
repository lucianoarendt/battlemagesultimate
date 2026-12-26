import { type Input, type MageId, type MapId, type MatchState, type SimEvent, NO_INPUT, createMatch, step } from '../src/index.ts';

export const idle: [Input, Input] = [{ ...NO_INPUT }, { ...NO_INPUT }];

/** Partida já em luta, com os magos onde o teste quiser e a suprema carregada. */
export function fight(a: MageId, b: MageId, opts: { map?: MapId; at?: [number, number, number, number]; seed?: number } = {}): MatchState {
  const s = createMatch({ map: opts.map ?? 'floresta', mages: [a, b], seed: opts.seed ?? 7 });
  while (s.phase === 'countdown') step(s, idle);
  const [ax, ay, bx, by] = opts.at ?? OPEN;
  Object.assign(s.mages[0], { x: ax, y: ay });
  Object.assign(s.mages[1], { x: bx, y: by });
  for (const m of s.mages) { m.cd = [0, 0, 0, 0, 0]; m.uc = 100; }
  return s;
}
/** Trecho aberto da Floresta: linha reta sem obstáculos. */
export const OPEN: [number, number, number, number] = [200, 278, 330, 278];

export function run(s: MatchState, ticks: number, input: (t: number) => [Input, Input] = () => idle): SimEvent[] {
  const all: SimEvent[] = [];
  for (let i = 0; i < ticks; i++) all.push(...step(s, input(i)));
  return all;
}
export const press = (b: number, a = 0, d = 130): Input => ({ b, a, d });
/** Aperta por um tick e solta. */
export const tap = (b: number, a = 0, d = 130) => (t: number): [Input, Input] => [t === 0 ? press(b, a, d) : { b: 0, a, d }, { ...NO_INPUT }];
