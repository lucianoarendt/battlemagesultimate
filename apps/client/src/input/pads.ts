import { Btn } from '@bm/sim';
import { type PadRead, OCTANT_BITS, octant, shape } from './pad-aim.ts';
import { Down, East, type Family, L1, L2, L3, Left, type Layout, North, R1, R2, R3, type RawPad, Right, Select, South, Start, type StdPad, Up, West, guessFamily, looksPlayable, normalize, shortName } from './pad-layout.ts';

export const ACTIONS = ['basic', 'skill1', 'skill2', 'move', 'ult', 'lock', 'pause'] as const;
export type Action = (typeof ACTIONS)[number];
export type Binds = Record<Action, number[]>;
const BITS: Partial<Record<Action, number>> = { basic: Btn.Basic, skill1: Btn.Skill1, skill2: Btn.Skill2, move: Btn.Move, ult: Btn.Ult };
const TWIN: Binds = { basic: [R2, R1], skill1: [L1, West], skill2: [L2, East], move: [South], ult: [North], lock: [L3], pause: [Start] };
/** Sem analógico direito, travar a mira passa a importar e ganha um botão à mão. */
const ONE_STICK: Binds = { basic: [West, R2], skill1: [L1], skill2: [East, L2], move: [South], ult: [North], lock: [R1], pause: [Start] };

/** Troca de mago na história, quando a pessoa não deu outro uso a eles. */
export const SWAP = [Select, R3] as const;

/** O que se guarda de cada controle neste navegador. */
export interface Profile { layout?: Layout; binds?: Binds; icons?: Family; swap?: boolean; dead?: number; center?: number[] }
export const DEAD = 0.18;
export interface Pad { index: number; key: string; name: string; raw: RawPad; std: StdPad; profile: Profile; ready: boolean; family: Family }
export type UiAct = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'start' | 'del';

interface Live { pad: Pad; down: boolean[]; /** Apertados que não valem até soltar. */ dull: boolean[]; first: Map<number, number>; tapped: Set<number>; oct: number | null; dir: UiAct | null; again: number }
export interface Store { load(): Record<string, Profile>; save(all: Record<string, Profile>): void }
export const PADS_KEY = 'bm:controles';
const BROWSER: Store = {
  load: () => { try { return JSON.parse(localStorage.getItem(PADS_KEY) ?? '{}') as Record<string, Profile>; } catch { return {}; } },
  save: (all) => { try { localStorage.setItem(PADS_KEY, JSON.stringify(all)); } catch { /* navegação privada: vale só nesta visita */ } },
};
const ON = 0.5, OFF = 0.35;

/** Todos os controles ligados. `poll` roda uma vez por quadro; as fontes de entrada leem dali. */
export class Pads {
  private readonly live = new Map<number, Live>();
  private profiles: Record<string, Profile>;
  private readonly get: () => readonly (RawPad | null)[];
  private readonly store: Store;
  private readonly focused: () => boolean;
  /** Na luta. Fora dela nada fica anotado para virar golpe depois. */
  enabled = false;
  /** Controle entregue ao assistente ou à troca de botões: não navega nem joga. */
  captive: number | null = null;
  onUi: (index: number, act: UiAct) => void = () => undefined;
  /** Qualquer botão, para acordar o som e pular a entrada. */
  onPress: (index: number) => void = () => undefined;
  /** Apertaram um botão num controle que ainda não sabemos ler. */
  onStranger: (index: number) => void = () => undefined;
  /** Quem responde verdadeiro fica com o aperto: ele não joga nem navega. */
  claim: (index: number) => boolean = () => false;
  onLost: (index: number) => void = () => undefined;

  constructor(get: () => readonly (RawPad | null)[] = () => navigator.getGamepads?.() ?? [], store: Store = BROWSER, focused: () => boolean = () => document.hasFocus()) {
    this.get = get; this.store = store; this.focused = focused; this.profiles = store.load();
  }

  get list(): Pad[] { return [...this.live.values()].map((l) => l.pad); }
  pad(i: number | null): Pad | null { return i === null ? null : this.live.get(i)?.pad ?? null; }

  poll(now: number): void {
    const seen = new Set<number>(), focus = this.focused();
    let all: readonly (RawPad | null)[] = [];
    try { all = this.get(); } catch { /* bloqueado pela página que hospeda o jogo */ }
    for (const raw of all) {
      if (!raw?.connected || !looksPlayable(raw)) continue;
      seen.add(raw.index);
      let l = this.live.get(raw.index);
      if (l && l.pad.raw.id !== raw.id) { this.live.delete(raw.index); this.onLost(raw.index); l = undefined; }
      if (!l) { l = this.meet(raw, now); this.live.set(raw.index, l); }
      this.update(l, raw, now, focus);
    }
    for (const i of [...this.live.keys()]) if (!seen.has(i)) { this.live.delete(i); this.onLost(i); }
  }

  private meet(raw: RawPad, now: number): Live {
    const base = `${raw.id}|${raw.buttons.length}|${raw.axes.length}`, own = `${base}#${raw.index}`, profile = { ...(this.profiles[own] ?? this.profiles[base] ?? {}) };
    const pad: Pad = { index: raw.index, key: base, name: shortName(raw.id), raw, profile, std: normalize(raw, null), ready: false, family: 'num' };
    const l: Live = { pad, down: [], dull: [], first: new Map(), tapped: new Set(), oct: null, dir: null, again: 0 };
    this.refresh(l);
    // O navegador só mostra o controle depois de um botão. Esse primeiro aperto vale quando soltar; botão emperrado nunca vale.
    this.pressed(pad).forEach((p, i) => { l.down[i] = p; if (p) { l.dull[i] = true; l.first.set(i, now); } });
    return l;
  }
  private refresh(l: Live): void {
    const { pad } = l;
    pad.ready = pad.raw.mapping === 'standard' || !!pad.profile.layout;
    pad.family = pad.profile.icons ?? guessFamily(pad.raw);
    pad.std = normalize(pad.raw, pad.profile.layout ?? null, pad.profile.center);
  }
  private pressed(pad: Pad): boolean[] { return pad.ready ? pad.std.buttons.map((v) => v > ON) : pad.raw.buttons.map((x) => x.pressed || x.value > ON); }

  private update(l: Live, raw: RawPad, now: number, focus: boolean): void {
    const { pad } = l; pad.raw = raw; pad.std = normalize(raw, pad.profile.layout ?? null, pad.profile.center);
    const vals = pad.ready ? pad.std.buttons : raw.buttons.map((x) => Math.max(x.value, x.pressed ? 1 : 0));
    vals.forEach((v, i) => {
      const was = l.down[i] ?? false, is = v > (was ? OFF : ON); l.down[i] = is;
      if (!focus) { l.dull[i] = is; l.first.delete(i); return; }
      if (is && !was) this.press(l, i, now);
      if (!is && was) { const at = l.first.get(i); l.first.delete(i); l.dull[i] = false; if (at !== undefined && now - at < 2000 && l.first.size === 0) this.press(l, i, now); }
    });
    if (!focus) { l.tapped.clear(); l.dir = null; l.oct = null; return; }
    this.steer(l, now);
  }

  private press(l: Live, i: number, now: number): void {
    const { pad } = l;
    if (this.captive === pad.index) return;
    if (!pad.ready) { this.onPress(pad.index); this.onStranger(pad.index); return; }
    if (this.claim(pad.index)) return;
    if (this.enabled) l.tapped.add(i);
    this.onPress(pad.index);
    const ok = pad.profile.swap ? East : South, back = pad.profile.swap ? South : East;
    const act: UiAct | null = i === ok ? 'ok' : i === back ? 'back' : i === West ? 'del' : i === Start || (this.enabled && this.binds(pad).pause.includes(i)) ? 'start' : null;
    if (act) this.onUi(pad.index, act);
    void now;
  }

  /** Direcional ou analógico esquerdo nos menus, repetindo enquanto seguram. */
  private steer(l: Live, now: number): void {
    const { pad } = l; if (!pad.ready || this.captive === pad.index) { l.dir = null; return; }
    const s = pad.std, [x, y] = s.axes, edge = l.dir ? 0.4 : 0.6;
    let dir: UiAct | null = s.buttons[Up]! > ON ? 'up' : s.buttons[Down]! > ON ? 'down' : s.buttons[Left]! > ON ? 'left' : s.buttons[Right]! > ON ? 'right' : null;
    if (!dir && Math.max(Math.abs(x), Math.abs(y)) > edge) dir = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
    if (dir !== l.dir) { l.dir = dir; l.again = now + 400; if (dir) this.onUi(pad.index, dir); } else if (dir && now >= l.again) { l.again = now + 120; this.onUi(pad.index, dir); }
  }

  binds(pad: Pad): Binds { return pad.profile.binds ?? (this.hasAim(pad) ? TWIN : ONE_STICK); }
  hasAim(pad: Pad): boolean { const lay = pad.profile.layout; return lay ? !!lay.axes[2] && !!lay.axes[3] : pad.raw.axes.length >= 4; }
  hasStick(pad: Pad): boolean { const lay = pad.profile.layout; return lay ? !!lay.axes[0] && !!lay.axes[1] : pad.raw.axes.length >= 2; }

  /** Um tick de luta. Toque mais curto que um tick ainda vale, uma vez. */
  read(i: number): PadRead {
    const l = this.live.get(i), none: PadRead = { b: 0, swap: false, move: null, aim: null, lock: false, hasAim: true };
    if (!l || !this.enabled || !l.pad.ready || this.captive === i || !this.focused()) return none;
    const { pad } = l, s = pad.std, dead = pad.profile.dead ?? DEAD, map = this.binds(pad), on = (k: number): boolean => (!!l.down[k] && !l.dull[k]) || l.tapped.has(k);
    let b = 0; for (const [act, bit] of Object.entries(BITS)) if (map[act as Action].some(on)) b |= bit;
    const lock = map.lock.some(on), swap = SWAP.some((k) => on(k) && !Object.values(map).some((l) => l.includes(k))) || this.extra(l); l.tapped.clear();
    const dx = (s.buttons[Right]! > ON ? 1 : 0) - (s.buttons[Left]! > ON ? 1 : 0), dy = (s.buttons[Down]! > ON ? 1 : 0) - (s.buttons[Up]! > ON ? 1 : 0);
    const move = dx || dy ? { angle: Math.atan2(dy, dx), mag: 1 } : shape(s.axes[0], s.axes[1], dead);
    l.oct = move && move.mag > (l.oct === null ? 0.12 : 0.05) ? octant(move.angle, l.oct) : null;
    if (l.oct !== null) b |= OCTANT_BITS[l.oct]!;
    return { b, swap, move: l.oct === null ? null : move, aim: shape(s.axes[2], s.axes[3], dead), lock, hasAim: this.hasAim(pad) };
  }
  /** Controle configurado antes de existir a troca: serve um botão que ninguém ensinou, se vier sozinho. */
  private extra({ pad, down }: Live): boolean {
    const lay = pad.profile.layout; if (!lay || lay.buttons[Select] || lay.buttons[R3] || down.some(Boolean)) return false;
    return pad.raw.buttons.some((x, i) => x.pressed && !lay.buttons.some((b) => b && 'b' in b && b.b === i));
  }
  /** Direcional ou analógico esquerdo, fora da luta. */
  lean(i: number): [number, number] {
    const l = this.live.get(i); if (!l?.pad.ready || this.captive === i || !this.focused()) return [0, 0];
    const s = l.pad.std, x = (s.buttons[Right]! > ON ? 1 : 0) - (s.buttons[Left]! > ON ? 1 : 0), y = (s.buttons[Down]! > ON ? 1 : 0) - (s.buttons[Up]! > ON ? 1 : 0);
    if (x || y) return [x, y];
    const m = shape(s.axes[0], s.axes[1], l.pad.profile.dead ?? DEAD); return m ? [Math.cos(m.angle) * m.mag, Math.sin(m.angle) * m.mag] : [0, 0];
  }
  /** Analógico ou botão em uso agora: é por aqui que se percebe a troca de aparelho. */
  busy(pad: Pad): boolean { const l = this.live.get(pad.index)!; return pad.ready && (l.down.some((d, i) => d && !l.dull[i]) || pad.std.axes.some((v) => Math.abs(v) > 0.55)); }
  /** O que está apertado agora só volta a valer depois de solto: o A que abriu a luta não vira golpe. */
  hush(): void { for (const l of this.live.values()) { l.down.forEach((d, i) => { if (d) l.dull[i] = true; }); l.tapped.clear(); } }

  /** Guarda o perfil. Dois controles iguais ligados ao mesmo tempo ganham perfis separados. */
  save(i: number, patch: Partial<Profile>): void {
    const l = this.live.get(i); if (!l) return;
    const { pad } = l, own = `${pad.key}#${i}`, twin = this.list.some((p) => p !== pad && p.key === pad.key);
    Object.assign(pad.profile, patch);
    this.profiles[twin || own in this.profiles ? own : pad.key] = { ...pad.profile };
    this.store.save(this.profiles); this.refresh(l);
    l.down = this.pressed(pad); l.dull = [...l.down]; l.first.clear(); l.tapped.clear();
  }
  forget(i: number): void { const l = this.live.get(i); if (!l) return; const gone = [l.pad.key, `${l.pad.key}#${i}`]; this.profiles = Object.fromEntries(Object.entries(this.profiles).filter(([k]) => !gone.includes(k))); this.store.save(this.profiles); l.pad.profile = {}; this.refresh(l); }

  rumble(i: number, strong: number, weak: number, ms: number): void {
    const act = (this.live.get(i)?.pad.raw as { vibrationActuator?: { playEffect?(t: string, o: object): Promise<unknown> } } | undefined)?.vibrationActuator;
    try { act?.playEffect?.('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => undefined); } catch { /* sem motor */ }
  }
}
