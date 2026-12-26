import { Btn, StoryBtn } from '@bm/sim';
import { h } from '../ui/dom.ts';
import type { Controls } from './controls.ts';

export const hasTouch = (): boolean => matchMedia('(pointer: coarse)').matches;
const DEAD = 10, REACH = 46;

/** Dois direcionais (andar, mirar e atirar) e quatro botões. */
export function touchPad(controls: Controls): { el: HTMLElement; dispose: () => void } {
  const state = { b: 0, angle: null as number | null };
  controls.touch = state;
  const set = (mask: number, bits: number): void => { state.b = (state.b & ~mask) | bits; };
  const stick = (cls: string, onMove: (dx: number, dy: number, active: boolean) => void): HTMLElement => {
    const knob = h('i'), el = h('div', { class: `stick ${cls}` }, knob);
    let id = -1;
    const update = (e: PointerEvent): void => {
      const r = el.getBoundingClientRect();
      let dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
      const d = Math.hypot(dx, dy); if (d > REACH) { dx *= REACH / d; dy *= REACH / d; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      onMove(dx, dy, d > DEAD);
    };
    const end = (e: PointerEvent): void => { if (e.pointerId !== id) return; id = -1; knob.style.transform = ''; onMove(0, 0, false); };
    el.addEventListener('pointerdown', (e) => { id = e.pointerId; el.setPointerCapture(id); update(e); });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === id) update(e); });
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    return el;
  };
  const move = stick('move', (dx, dy, on) => {
    let b = 0;
    if (on) {
      const k = Math.round((Math.atan2(dy, dx) / Math.PI) * 4 + 8) % 8;
      if (k === 7 || k === 0 || k === 1) b |= Btn.Right; if (k >= 1 && k <= 3) b |= Btn.Down; if (k >= 3 && k <= 5) b |= Btn.Left; if (k >= 5 && k <= 7) b |= Btn.Up;
    }
    set(15, b);
  });
  const aim = stick('aim', (dx, dy, on) => { state.angle = on ? Math.atan2(dy, dx) : null; set(Btn.Basic, on ? Btn.Basic : 0); });
  const buttons = ([['1', Btn.Skill1], ['2', Btn.Skill2], ['3', Btn.Move], ['4', Btn.Ult], ['⇄', StoryBtn.Swap]] as const).map(([label, bit]) => {
    const el = h('button', { class: `tbtn t${label === '⇄' ? 'troca' : label}`, 'aria-label': label === '⇄' ? 'Trocar de mago' : `Habilidade ${label}` }, label);
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); set(bit, bit); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const) el.addEventListener(ev, () => set(bit, 0));
    return el;
  });
  return { el: h('div', { class: 'touch' }, h('p', { class: 'turn' }, 'Vire o celular de lado'), move, aim, ...buttons), dispose: () => { controls.touch = null; } };
}
