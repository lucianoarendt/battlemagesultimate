import { Btn, StoryBtn } from '@bm/sim';
import { h } from '../ui/dom.ts';
import type { Controls } from './controls.ts';
import { OCTANT_BITS, octant } from './pad-aim.ts';
import type { TouchRead } from './touch-aim.ts';

/** Aparelho de toque. Um controle com touchpad pode se passar por mouse, então o sistema também conta. */
export const hasTouch = (): boolean => matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && /Android|iPhone|iPad/.test(navigator.userAgent));
const DEAD = 10, REACH = 46;
/** Quantos ticks vale um toque solto: o bastante para não se perder no meio de outro golpe. */
const PULSE = 5;

interface Drag { angle: number; mag: number }
const pull = (dx: number, dy: number): Drag | null => { const d = Math.hypot(dx, dy); return d > DEAD ? { angle: Math.atan2(dy, dx), mag: Math.min(1, d / REACH) } : null; };
/** O dedo fica preso ao elemento até soltar, mesmo que saia de cima dele. */
function hold(el: HTMLElement, on: { down(x: number, y: number): void; move(x: number, y: number): void; up(cancelled: boolean): void }): void {
  let id: number | null = null;
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (id !== null) return; id = e.pointerId; try { el.setPointerCapture(id); } catch { /* o dedo já saiu */ } on.down(e.clientX, e.clientY); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === id) on.move(e.clientX, e.clientY); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.addEventListener(ev, (e) => { if (e.pointerId !== id) return; id = null; on.up(ev === 'pointercancel'); });
  el.addEventListener('contextmenu', (e) => { e.preventDefault(); });
}

/** As magias que se arrastam para mirar, e saem ao soltar. */
const SPELLS = [['1', Btn.Skill1], ['2', Btn.Skill2], ['4', Btn.Ult]] as const;

/**
 * Dois direcionais e os botões das magias. O da esquerda nasce onde o polegar pousar; o da direita atira enquanto apertado.
 * Os botões são só a área do dedo: o desenho, a recarga e o brilho são os do placar, que o CSS põe no mesmo lugar.
 */
export class TouchPad {
  readonly el: HTMLElement;
  private readonly controls: Controls;
  private walk: Drag | null = null; private oct: number | null = null;
  private firing = false; private shot: Drag | null = null;
  /** Magia com o dedo em cima, e para onde ele puxou. */
  private held: { bit: number; aim: Drag | null } | null = null;
  private pulse: { bit: number; aim: Drag | null; left: number } | null = null;
  private keep = 0;
  /** Apertados desde a última leitura: toque mais curto que um tick ainda vale. */
  private tapped = 0;

  constructor(controls: Controls) {
    this.controls = controls; controls.touch = this;
    const zone = h('div', { class: 'tzone' }), [move, moveKnob] = stick('move'), [aim, aimKnob] = stick('aim');
    let ox = 0, oy = 0, ox2 = 0, oy2 = 0;
    const centre = (el: HTMLElement): [number, number] => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    hold(zone, {
      down: (x, y) => { const [cx, cy] = centre(move); ox = x; oy = y; move.style.translate = `${x - cx}px ${y - cy}px`; move.classList.add('on'); },
      move: (x, y) => { this.walk = pull(x - ox, y - oy); knob(moveKnob, x - ox, y - oy); },
      up: () => { this.walk = null; this.oct = null; move.style.translate = ''; moveKnob.style.transform = ''; move.classList.remove('on'); },
    });
    hold(aim, {
      down: (x, y) => { [ox2, oy2] = centre(aim); this.firing = true; this.tapped |= Btn.Basic; this.shot = pull(x - ox2, y - oy2); knob(aimKnob, x - ox2, y - oy2); aim.classList.add('on'); },
      move: (x, y) => { this.shot = pull(x - ox2, y - oy2); knob(aimKnob, x - ox2, y - oy2); },
      up: () => { this.firing = false; this.shot = null; aimKnob.style.transform = ''; aim.classList.remove('on'); },
    });
    const button = (name: string, label: string): HTMLElement => h('div', { class: `tbtn t${name}`, role: 'button', 'aria-label': label });
    const spells = SPELLS.map(([name, bit]) => {
      const el = button(name, `Habilidade ${name}`); let sx = 0, sy = 0;
      hold(el, {
        down: (x, y) => { sx = x; sy = y; this.held = { bit, aim: null }; el.classList.add('on'); },
        move: (x, y) => { if (this.held?.bit === bit) this.held.aim = pull(x - sx, y - sy); },
        up: (cancelled) => { el.classList.remove('on'); if (this.held?.bit !== bit) return; if (!cancelled) this.pulse = { ...this.held, left: PULSE }; this.held = null; },
      });
      return el;
    });
    const quick = ([['3', Btn.Move, 'Habilidade 3'], ['troca', StoryBtn.Swap, 'Trocar de mago']] as const).map(([name, bit, label]) => {
      const el = button(name, label); if (name === 'troca') el.textContent = '⇄';
      hold(el, { down: () => { this.keep |= bit; this.tapped |= bit; el.classList.add('on'); }, move: () => undefined, up: () => { this.keep &= ~bit; el.classList.remove('on'); } });
      return el;
    });
    this.el = h('div', { class: 'touch' }, h('p', { class: 'turn' }, 'Vire o celular de lado'), zone, move, aim, ...spells, ...quick);
  }

  /** Alguém está apontando com o dedo: vale mostrar a mira. */
  get aiming(): boolean { return !!(this.held?.aim ?? this.shot); }
  read(): TouchRead {
    let b = this.keep | this.tapped | (this.firing ? Btn.Basic : 0); this.tapped = 0;
    this.oct = this.walk ? octant(this.walk.angle, this.oct) : null;
    if (this.oct !== null) b |= OCTANT_BITS[this.oct]!;
    let aim = this.held?.aim ?? this.shot;
    if (this.pulse) { b |= this.pulse.bit; aim = this.pulse.aim; if (--this.pulse.left <= 0) this.pulse = null; }
    return { b, move: this.walk?.angle ?? null, aim };
  }
  /** O jogo parou: nada que vinha apertado vale depois. */
  hush(): void { this.pulse = null; this.held = null; this.tapped = 0; this.keep = 0; this.firing = false; this.shot = null; this.walk = null; }
  dispose(): void { this.controls.touch = null; this.el.remove(); }
}

function stick(cls: string): [HTMLElement, HTMLElement] { const k = h('i'); return [h('div', { class: `stick ${cls}` }, k), k]; }
function knob(el: HTMLElement, dx: number, dy: number): void { const d = Math.hypot(dx, dy), k = d > REACH ? REACH / d : 1; el.style.transform = `translate(${dx * k}px,${dy * k}px)`; }
