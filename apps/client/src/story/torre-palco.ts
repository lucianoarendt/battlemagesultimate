import { type Cine, PAN_H, PAN_W, clamp01, rnd } from '../ui/cine.ts';
import { person, put, scenery, wash } from './atuar.ts';
import { prop } from './neve.ts';
import { bolt } from './tempestade.ts';

/** Os lugares da Torre dos Raios nas medidas do panorama, para as cenas em que alguém atua. */
const DARK = '#141030';
export function hall(s: Cine, dark = 0): void { scenery(s, 'torre_ceu'); scenery(s, 'torre_sala'); wash(s, DARK, dark); }
export function roof(s: Cine, dark = 0): void { scenery(s, 'torre_ceu'); scenery(s, 'torre_topo'); wash(s, DARK, dark); }
export function town(s: Cine, dark = 0): void { scenery(s, 'torre_ceu'); s.layer('torre', 20, PAN_H - s.H + 30); scenery(s, 'torre_rua'); wash(s, DARK, dark); }
/** O céu que apareceu quando a cidade se apagou. */
export function starry(s: Cine, t: number, floor = 250): void { wash(s, '#070a24', 0.7, 'source-over'); for (let i = 0; i < 260; i++) s.dot(rnd(i + 70) * PAN_W, rnd(i + 31) ** 1.2 * floor, 1 + (rnd(i) > 0.9 ? 1.4 : rnd(i) * 0.8), i % 5 ? '#ffffff' : i % 2 ? '#c8d8ff' : '#fff0c0', 0.55 + 0.45 * Math.sin(t * 2 + i)); }
/** A rua sem a luz da torre. */
export function dimTown(s: Cine, t: number): void { scenery(s, 'torre_ceu'); starry(s, t); scenery(s, 'torre_rua_noite'); wash(s, DARK, 0.12); }

/** Onde ficam os pés de quem está na ponta do para-raios. */
export const TIP = 97;
/** O para-raios em pé no vão da sala, com ele na ponta. `turn`: 0 de costas, 1 com o rosto virado, 2 de frente para quem chegou. */
export function perch(s: Cine, t: number, x: number, y: number, k: number, turn: number, lit = 0): void { prop(s, 'pararaio', 0, x, y, { k }); s.mage('voltaire', 'idle', t * 4, x, y - 97 * k, { k: 1.25 * k, dir: [4, 3, 1][turn]!, tint: '#120e2c', tk: turn === 2 ? 0 : 0.42 * (1 - lit) }); }
/** O mesmo, em tamanho de cartaz, para as cinemáticas. `lit` é quanto o raio o ilumina; no resto do tempo ele é quase só contorno. */
export function onRod(s: Cine, id: string, f: number, x: number, y: number, k: number, o: { flip?: boolean; lit?: number } = {}): void { prop(s, 'pararaio', 0, x, y, { k }); const dim = 0.42 * (1 - clamp01(o.lit ?? 0)); put(s, id, f, x, y - TIP * k, { k: 1.06, flip: o.flip ?? false, ...(dim > 0.02 && { tint: '#120e2c', tk: dim }) }); }
/** Faíscas que sobem pelo ferro. */
export function crackle(s: Cine, t: number, x: number, y: number, tall: number, c: readonly string[]): void { for (let i = 0; i < 4; i++) { const n = Math.floor(t * 11) + i * 9; if (rnd(n) > 0.45) bolt(s, [x - 22 + rnd(n) * 44, y - tall * rnd(n + 1)], [x - 22 + rnd(n + 2) * 44, y - tall * rnd(n + 3)], 0.8, n, 1, c); } }
/** A mão livre do Voltaire em `volt_linha`, a partir do pé dele. */
export const PALM = [[-45, -45], [-50, -66], [-56, -90], [-56, -90]] as const;
/** Criança com a luz do vidro no rosto. */
export function lit(s: Cine, i: number, f: number, x: number, y: number, t: number, o: { k?: number; flip?: boolean } = {}): void { person(s, `luz_${i}`, f, x, y, o); s.glow(x + (o.flip ? -8 : 8), y - 18, 32, '#7fe0d0', 0.6 + 0.1 * Math.sin(t * 8 + i * 2)); }
/** Tamanho das crianças e do pai dos cartazes ao lado de quem atua: a folha dos dois já é a mesma. */
export const KID = 1;
