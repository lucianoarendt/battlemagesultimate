import { Btn, type Input, StoryBtn, clamp, radToAim } from '@bm/sim';
import type { InputSource } from '../game/session.ts';
import { keyboardAim } from './keyboard-aim.ts';
import { OCTANT_BITS, padAim } from './pad-aim.ts';
import { Pads } from './pads.ts';
import { type TouchRead, touchAim } from './touch-aim.ts';
import { type Seat, Seats, type Token, padOf } from './seats.ts';

type Keymap = Record<string, number>;
const MOVE_WASD: Keymap = { KeyW: Btn.Up, KeyS: Btn.Down, KeyA: Btn.Left, KeyD: Btn.Right };
const MOVE_ARROWS: Keymap = { ArrowUp: Btn.Up, ArrowDown: Btn.Down, ArrowLeft: Btn.Left, ArrowRight: Btn.Right };
/** Mão direita ao lado do WASD, para jogar sem mouse. */
const CAST_FGH: Keymap = { KeyF: Btn.Basic, KeyG: Btn.Skill1, KeyH: Btn.Skill2, Space: Btn.Move, KeyT: Btn.Ult };
const CAST_KJL: Keymap = { KeyK: Btn.Basic, KeyJ: Btn.Skill1, KeyL: Btn.Skill2, KeyM: Btn.Move, KeyI: Btn.Ult };

/** Trocar de mago, na história. */
const SWAP_KEYS: Keymap = { Tab: StoryBtn.Swap, KeyX: StoryBtn.Swap };
export const SOLO_KEYS: Keymap = { ...MOVE_WASD, ...MOVE_ARROWS, KeyQ: Btn.Skill1, KeyE: Btn.Skill2, KeyR: Btn.Ult, ShiftLeft: Btn.Move, ...CAST_FGH };
export const DUO_KEYS: [Keymap, Keymap] = [{ ...MOVE_WASD, ...CAST_FGH }, { ...MOVE_ARROWS, ...CAST_KJL }];
export const SOLO_LABELS = ['Clique', 'Q', 'E', 'Espaço', 'R'] as const;
export const DUO_LABELS = [['F', 'G', 'H', 'Espaço', 'T'], ['K', 'J', 'L', 'M', 'I']] as const;

/** O que a pessoa está usando agora, quando joga sozinha neste aparelho. */
export type Using = 'keys' | number;

export class Controls {
  private readonly held = new Set<string>();
  /** Apertadas desde a última leitura: um toque mais curto que um tick ainda vale. */
  private readonly tapped = new Set<string>();
  private mouse = { x: 0, y: 0, down: false, tap: false, right: false };
  private mouseAims = true;
  private facing: [number, number] = [0, Math.PI];
  /** Preenchido pela camada de toque. */
  touch: { read(): TouchRead; hush(): void } | null = null;
  private readonly finger = touchAim(0);
  toWorld: (x: number, y: number) => { x: number; y: number } = (x, y) => ({ x, y });
  private on = false;
  readonly pads: Pads;
  /** Quem senta em cada lado no modo de dois. */
  readonly seats = new Seats();
  /** Ajuda leve de mira, só no controle. */
  assist: () => boolean = () => true;
  /** Quanto a mira do toque se adianta a quem anda. Contra gente fica em zero: aí ela acerta tanto quanto um mouse. */
  lead: () => number = () => 0;
  using: Using = 'keys';
  onUsing: (u: Using) => void = () => undefined;
  /** Há dois magos em campo na história: vale a troca, e um controle a mais pode ser de outra pessoa. */
  crew = false;
  /** O controle da segunda pessoa, na história. */
  guest: number | null = null;
  /** Controles que a primeira pessoa já disse que são dela. */
  readonly mine = new Set<number>();
  private readonly soloPad = padAim(0);
  private readonly guestPad = padAim(0);
  /** Ninguém disse ainda de quem é este controle. */
  stray(i: number): boolean { return this.crew && i !== this.using && i !== this.guest && !this.mine.has(i); }
  get enabled(): boolean { return this.on; }
  /** Ao entrar na luta, botão de controle que já vinha apertado do menu espera ser solto. Tecla segurada vale. */
  set enabled(v: boolean) { if (v !== this.on) this.touch?.hush(); if (v && !this.on) this.pads.hush(); this.on = v; this.pads.enabled = v; }

  constructor(canvas: HTMLElement, pads = new Pads()) {
    this.pads = pads;
    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      // Anota mesmo com o menu aberto e mesmo na repetição do teclado: quem voltou do menu ou de outra janela sem soltar a tecla continua andando.
      this.held.add(e.code);
      this.use('keys');
      if (!this.enabled) return;
      if (e.code in SOLO_KEYS || (this.crew && e.code in SWAP_KEYS) || e.code in DUO_KEYS[1]) e.preventDefault();
      if (e.repeat) return;
      this.tapped.add(e.code);
      if (e.code in CAST_FGH && e.code !== 'Space') this.mouseAims = false;
    });
    // Clique ou toque em qualquer tela, não só na arena.
    addEventListener('pointerdown', () => { this.use('keys'); }, true);
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => { this.held.clear(); this.mouse.down = false; this.mouse.right = false; });
    canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; this.mouse.x = e.clientX; this.mouse.y = e.clientY; const far = Math.abs(e.movementX) + Math.abs(e.movementY); if (far > 2) this.mouseAims = true; if (far > 8) this.use('keys'); });
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouseAims = true;
      if (e.button === 0) { this.mouse.down = true; this.mouse.tap = true; }
      if (e.button === 2) this.mouse.right = true;
    });
    addEventListener('pointerup', (e) => { if (e.button === 0) this.mouse.down = false; if (e.button === 2) this.mouse.right = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  use(u: Using): void { if (u !== this.using) { this.using = u; this.onUsing(u); } }
  /** Uma vez por quadro: lê os controles e percebe quem passou a ser usado. */
  poll(now: number): void {
    this.pads.poll(now);
    const busy = this.pads.list.filter((p) => this.pads.busy(p) && p.index !== this.guest && !this.stray(p.index));
    if (busy.length && !busy.some((p) => p.index === this.using)) this.use(busy[0]!.index);
    if (this.using !== 'keys' && !this.pads.pad(this.using)) this.use('keys');
  }

  /** Para onde se quer andar fora da luta, no Santuário: setas, WASD, direcional ou analógico. Vetor de tamanho até 1. */
  stroll(): [number, number] {
    let x = 0, y = 0;
    for (const [code, bit] of Object.entries({ ...MOVE_WASD, ...MOVE_ARROWS })) if (this.held.has(code)) { x += bit === Btn.Right ? 1 : bit === Btn.Left ? -1 : 0; y += bit === Btn.Down ? 1 : bit === Btn.Up ? -1 : 0; }
    for (const p of this.pads.list) { if (!p.ready) continue; const [dx, dy] = this.pads.lean(p.index); x += dx; y += dy; }
    const d = Math.hypot(x, y); return d > 1 ? [x / d, y / d] : [x, y];
  }
  private read(map: Keymap): number {
    let b = 0;
    for (const [code, bit] of Object.entries(map)) if (this.held.has(code) || this.tapped.has(code)) { b |= bit; this.tapped.delete(code); }
    if ((b & 3) === 3) b &= ~3;
    if ((b & 12) === 12) b &= ~12;
    return b;
  }

  /** Um jogador: teclado, mouse, toque ou controle, o que ele estiver usando. */
  readonly solo: InputSource = (a) => {
    if (this.using === 'keys') { const swap = this.crew && this.enabled ? this.read(SWAP_KEYS) : 0, i = this.keyboard(a); return swap ? { ...i, b: i.b | swap } : i; }
    return this.pilot(this.using, this.soloPad, a);
  };
  /** A segunda pessoa na história. */
  readonly second: InputSource = (a) => (this.guest === null ? pack(0, 0, 180) : this.pilot(this.guest, this.guestPad, a));
  private pilot(pad: number, aim: ReturnType<typeof padAim>, a: Parameters<InputSource>[0]): Input {
    const r = this.pads.read(pad), i = aim(r, a, this.assist());
    return this.crew && r.swap ? { ...i, b: i.b | StoryBtn.Swap } : i;
  }

  private readonly keyboard: InputSource = (a) => {
    let b = this.enabled ? this.read(SOLO_KEYS) : 0;
    if (this.touch) {
      if (!this.enabled) return this.finger({ b: 0, move: null, aim: null }, a, { assist: false, lead: 0 });
      const r = this.touch.read(), k = OCTANT_BITS.findIndex((bits) => bits === (b & 15)); // um teclado ligado ao celular soma
      return this.finger({ b: r.b | b, move: r.move ?? (k < 0 ? null : (k * Math.PI) / 4), aim: r.aim }, a, { assist: this.assist(), lead: this.lead() });
    }
    if (this.enabled && (this.mouse.down || this.mouse.tap)) b |= Btn.Basic;
    if (this.enabled && this.mouse.right) b |= Btn.Move;
    this.mouse.tap = false;
    if (this.mouseAims) {
      const w = this.toWorld(this.mouse.x, this.mouse.y);
      // O feitiço sai na altura do peito; mirar no corpo do rival precisa acertar o corpo.
      const dx = w.x - a.me.x, dy = w.y + 16 - a.me.y;
      this.facing[0] = Math.atan2(dy, dx);
      return pack(b, this.facing[0], Math.hypot(dx, dy));
    }
    const k = keyboardAim(b, this.facing[0], a);
    this.facing[0] = k.angle;
    return pack(b, k.angle, k.dist);
  };

  /** Um lado do modo de dois. O aparelho é procurado a cada tick, então dá para trocar no meio da luta. */
  seat(seat: Seat): InputSource {
    const aim = padAim(seat === 0 ? 0 : Math.PI);
    return (a) => {
      const who: Token | null = this.seats.who[seat], pad = padOf(who);
      if (pad !== null) return aim(this.pads.read(pad), a, this.assist());
      if (!who) return pack(0, this.facing[seat], 180);
      if (this.seats.soloKeys(seat)) return this.keyboard(a);
      const b = this.enabled ? this.read(DUO_KEYS[who === 'left' ? 0 : 1]) : 0, k = keyboardAim(b, this.facing[seat], a);
      this.facing[seat] = k.angle;
      return pack(b, k.angle, k.dist);
    };
  }
}

const pack = (b: number, angle: number, dist: number): Input => ({ b, a: radToAim(angle), d: Math.round(clamp(dist, 0, 640)) });
