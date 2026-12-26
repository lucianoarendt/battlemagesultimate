import { Btn, type Input, angleDiff, clamp, radToAim } from '@bm/sim';
import type { Aimer, InputSource } from '../game/session.ts';

type Keymap = Record<string, number>;
const MOVE_WASD: Keymap = { KeyW: Btn.Up, KeyS: Btn.Down, KeyA: Btn.Left, KeyD: Btn.Right };
const MOVE_ARROWS: Keymap = { ArrowUp: Btn.Up, ArrowDown: Btn.Down, ArrowLeft: Btn.Left, ArrowRight: Btn.Right };
/** Mão direita ao lado do WASD, para jogar sem mouse. */
const CAST_FGH: Keymap = { KeyF: Btn.Basic, KeyG: Btn.Skill1, KeyH: Btn.Skill2, Space: Btn.Move, KeyT: Btn.Ult };
const CAST_KJL: Keymap = { KeyK: Btn.Basic, KeyJ: Btn.Skill1, KeyL: Btn.Skill2, KeyM: Btn.Move, KeyI: Btn.Ult };

export const SOLO_KEYS: Keymap = { ...MOVE_WASD, ...MOVE_ARROWS, KeyQ: Btn.Skill1, KeyE: Btn.Skill2, KeyR: Btn.Ult, ShiftLeft: Btn.Move, ...CAST_FGH };
export const DUO_KEYS: [Keymap, Keymap] = [{ ...MOVE_WASD, ...CAST_FGH }, { ...MOVE_ARROWS, ...CAST_KJL }];
export const SOLO_LABELS = ['Clique', 'Q', 'E', 'Espaço', 'R'] as const;
export const DUO_LABELS = [['F', 'G', 'H', 'Espaço', 'T'], ['K', 'J', 'L', 'M', 'I']] as const;

/** Sem mouse, mira para onde anda e gruda no rival se ele estiver mais ou menos nessa direção. */
const ASSIST = 0.95;
export function keyboardAim(b: number, last: number, { me, foe }: Aimer): { angle: number; dist: number } {
  const dx = (b & Btn.Right ? 1 : 0) - (b & Btn.Left ? 1 : 0), dy = (b & Btn.Down ? 1 : 0) - (b & Btn.Up ? 1 : 0);
  const facing = dx || dy ? Math.atan2(dy, dx) : last;
  if (foe.ghost || foe.dead) return { angle: facing, dist: 180 };
  const to = Math.atan2(foe.y - me.y, foe.x - me.x), dist = Math.hypot(foe.x - me.x, foe.y - me.y);
  const cone = dist < 120 ? Math.PI : ASSIST;
  return Math.abs(angleDiff(to, facing)) < cone ? { angle: to, dist } : { angle: facing, dist: 180 };
}

export class Controls {
  private readonly held = new Set<string>();
  /** Apertadas desde a última leitura: um toque mais curto que um tick ainda vale. */
  private readonly tapped = new Set<string>();
  private mouse = { x: 0, y: 0, down: false, tap: false, right: false };
  private mouseAims = true;
  private facing: [number, number] = [0, Math.PI];
  /** Preenchido pela camada de toque. */
  touch: { b: number; angle: number | null } | null = null;
  toWorld: (x: number, y: number) => { x: number; y: number } = (x, y) => ({ x, y });
  enabled = false;

  constructor(canvas: HTMLElement) {
    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      // Anota mesmo com o menu aberto e mesmo na repetição do teclado: quem voltou do menu ou de outra janela sem soltar a tecla continua andando.
      this.held.add(e.code);
      if (!this.enabled) return;
      if (e.code in SOLO_KEYS || e.code in DUO_KEYS[1]) e.preventDefault();
      if (e.repeat) return;
      this.tapped.add(e.code);
      if (e.code in CAST_FGH && e.code !== 'Space') this.mouseAims = false;
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => { this.held.clear(); this.mouse.down = false; this.mouse.right = false; });
    canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) this.mouseAims = true; });
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouseAims = true;
      if (e.button === 0) { this.mouse.down = true; this.mouse.tap = true; }
      if (e.button === 2) this.mouse.right = true;
    });
    addEventListener('pointerup', (e) => { if (e.button === 0) this.mouse.down = false; if (e.button === 2) this.mouse.right = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private read(map: Keymap): number {
    let b = 0;
    for (const [code, bit] of Object.entries(map)) if (this.held.has(code) || this.tapped.has(code)) { b |= bit; this.tapped.delete(code); }
    if ((b & 3) === 3) b &= ~3;
    if ((b & 12) === 12) b &= ~12;
    return b;
  }

  /** Um jogador: mouse, teclado sozinho ou toque, o que ele estiver usando. */
  readonly solo: InputSource = (a) => {
    let b = this.enabled ? this.read(SOLO_KEYS) : 0;
    if (this.touch) {
      b |= this.touch.b;
      const k = keyboardAim(b, this.facing[0], a);
      this.facing[0] = this.touch.angle ?? k.angle;
      return pack(b, this.facing[0], this.touch.angle === null ? k.dist : 200);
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

  /** Dois no mesmo teclado, como na primeira versão do jogo. */
  duo(player: 0 | 1): InputSource {
    return (a) => {
      const b = this.enabled ? this.read(DUO_KEYS[player]) : 0, k = keyboardAim(b, this.facing[player], a);
      this.facing[player] = k.angle;
      return pack(b, k.angle, k.dist);
    };
  }
}

const pack = (b: number, angle: number, dist: number): Input => ({ b, a: radToAim(angle), d: Math.round(clamp(dist, 0, 640)) });
