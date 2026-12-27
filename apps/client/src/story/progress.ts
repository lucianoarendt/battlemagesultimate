import { BOONS, CARRY, CHAPTERS, DUNGEON_IDS, DUNGEONS, type DungeonId, MAGE_IDS, type MageId, RELICS, type StorySave, freeMages } from '@bm/sim';

/** O que a pessoa já fez na história. Fica só neste navegador; o código leva para outro. */
export interface Progress { /** Capítulos terminados. */ done: number[]; /** Fragmentos de alma guardados. */ frag: number; boons: Record<string, number>; /** Livros das estantes que vão na próxima viagem. */ carry: string[]; /** Cenas já vistas: da segunda vez, um toque pula. */ seen: string[]; /** Última fogueira. */ run: { dungeon: DungeonId; save: StorySave; /** Planta da dungeon em que foi guardada: `lit` e `gone` são índices dela. */ plan: number } | null }
export const STORY_KEY = 'bm:historia';
/** Suba quando objetos entrarem ou saírem do mapa de uma dungeon: tentativas antigas são descartadas, o resto do progresso fica. */
export const PLAN = 2;
export const blank = (): Progress => ({ done: [], frag: 0, boons: {}, carry: [], seen: [], run: null });

const num = (v: unknown, max = 1e6): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
const ints = (v: unknown, max: number): number[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is number => Number.isInteger(x) && x >= 0 && x <= max))] : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {});

/** Aceita qualquer coisa e devolve um progresso que o jogo entende. O código vem de fora: nada nele é confiável. */
export function sane(raw: unknown): Progress {
  const r = obj(raw), b = obj(r['boons']), run = obj(r['run']), sv = obj(run['save']), id = run['dungeon'];
  const out: Progress = { ...blank(), done: ints(r['done'], CHAPTERS.length).filter((n) => CHAPTERS.some((c) => c.n === n && c.dungeon)), frag: num(r['frag'], 9999), seen: Array.isArray(r['seen']) ? r['seen'].filter((x): x is string => typeof x === 'string').slice(0, 100) : [] };
  for (const def of Object.values(BOONS)) { const n = num(b[def.id], def.costs.length); if (n) out.boons[def.id] = n; }
  if (Array.isArray(r['carry'])) out.carry = [...new Set(r['carry'].filter((x): x is string => typeof x === 'string' && !!out.boons[x] && BOONS[x]!.shelf > 0))].slice(0, CARRY);
  if (typeof id === 'string' && (DUNGEON_IDS as string[]).includes(id) && run['plan'] === PLAN && Array.isArray(sv['rooms'])) {
    const d = DUNGEONS[id as DungeonId], rooms = sv['rooms'] as unknown[];
    if (rooms.length === d.rooms.length && num(sv['x']) && num(sv['y'])) out.run = { plan: PLAN, dungeon: id as DungeonId, save: { x: num(sv['x']), y: num(sv['y']), known: [...new Set([...d.known, ...ints(sv['known'], 4)])].sort(), relics: Array.isArray(sv['relics']) ? [...new Set(sv['relics'].filter((x): x is string => typeof x === 'string' && Object.hasOwn(RELICS, x)))] : [], rooms: rooms.map((x) => (x === 2 ? 2 : 0)), lit: ints(sv['lit'], 999), gone: ints(sv['gone'], 999), frag: num(sv['frag'], 999), uc: num(sv['uc'], 100), ...(sv['duo'] === true && d.ally ? { duo: true } : {}) } };
  }
  return out;
}

function load(): Progress { try { return sane(JSON.parse(localStorage.getItem(STORY_KEY) ?? '{}')); } catch { return blank(); } }
export const progress: Progress = load();
export function saveProgress(patch: Partial<Progress>): void {
  Object.assign(progress, patch);
  try { localStorage.setItem(STORY_KEY, JSON.stringify(progress)); } catch { /* navegação privada: vale só nesta visita */ }
}
/** Magos que esta pessoa pode usar no x1. */
export const myMages = (): MageId[] => freeMages(MAGE_IDS, progress.done);

const HEAD = 'BM1-';
const check = (s: string): string => { let k = 7; for (let i = 0; i < s.length; i++) k = (k * 31 + s.charCodeAt(i)) >>> 0; return (k % 46656).toString(36).padStart(3, '0'); };
export const toCode = (p: Progress): string => { const body = btoa(JSON.stringify({ ...p, seen: [] })).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', ''); return HEAD + check(body) + body; };
/** Nulo quando o código está cortado ou não é nosso. */
export function fromCode(text: string): Progress | null {
  const t = text.replace(/\s+/g, ''); if (!t.startsWith(HEAD) || t.length > 6000) return null;
  const body = t.slice(HEAD.length + 3); if (check(body) !== t.slice(HEAD.length, HEAD.length + 3)) return null;
  try { return sane(JSON.parse(atob(body.replaceAll('-', '+').replaceAll('_', '/')))); } catch { return null; }
}
/** A mesa está sempre aberta; a estante de um mago abre com o capítulo dele vencido. */
export const shelfOpen = (p: Progress, shelf: number): boolean => shelf === 0 || p.done.includes(shelf);
/** Sobe um livro de nível. Quem estreia já vai na viagem, se houver lugar. */
export function buyBoon(p: Progress, id: string): Progress | null {
  const def = BOONS[id], n = p.boons[id] ?? 0, cost = def?.costs[n];
  if (!def || cost === undefined || p.frag < cost || !shelfOpen(p, def.shelf)) return null;
  const goes = def.shelf > 0 && n === 0 && p.carry.length < CARRY;
  return { ...p, frag: p.frag - cost, boons: { ...p.boons, [id]: n + 1 }, carry: goes ? [...p.carry, id] : p.carry };
}
/** Põe ou tira um livro da viagem. Nulo quando não há lugar, ou quando ele não é de levar. */
export function toggleCarry(p: Progress, id: string): Progress | null {
  if (p.carry.includes(id)) return { ...p, carry: p.carry.filter((x) => x !== id) };
  return !p.boons[id] || !BOONS[id]?.shelf || p.carry.length >= CARRY ? null : { ...p, carry: [...p.carry, id] };
}
/** As melhorias que valem na dungeon: as da mesa e os livros levados. */
export const packed = (p: Progress): Record<string, number> => Object.fromEntries(Object.entries(p.boons).filter(([id]) => !BOONS[id]?.shelf || p.carry.includes(id)));
/** Livros que dá para comprar agora. */
export const affordable = (p: Progress): number => Object.values(BOONS).filter((b) => buyBoon(p, b.id)).length;
