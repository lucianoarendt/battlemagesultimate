import { h } from './dom.ts';

const at = (r: number, a: number): string => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
/** Traços de cada runa, numa caixa de 8 por 14 centrada na origem. */
const RUNES = ['M-3-7V7M-3-7L4-2L-3 2', 'M0-7V7M0-3L4-7M0 1L4-3', 'M-3-7V7M4-7V7M-3-3L4 3', 'M0-7V7M-4-3L4 3', 'M-3 7V-7L4 0L-3 3', 'M0-7L-4 0L0 7L4 0Z', 'M-4-7L4 7M4-7L-4 7', 'M0-7V7M0-7L-4-3M0-7L4-3', 'M-3-7V0L4 0V7', 'M-4-7L0 0L4-7M0 0V7', 'M3-7L-3 0L3 7', 'M-3-7L3-3L-3 1L3 7'];

const N = 24, TAU = Math.PI * 2;
const ring = `<circle r="195"/><circle r="191" class="thin"/><circle r="162"/>${Array.from({ length: N }, (_, i) => `<path transform="rotate(${(i * 360) / N}) translate(0 -177)" d="${RUNES[(i * 7) % RUNES.length]}"/>`).join('')}`;
const tips = Array.from({ length: 7 }, (_, i) => at(150, (i * TAU) / 7 - Math.PI / 2));
const star = `<circle r="150" class="thin"/><path d="M${tips.map((_, i) => tips[(i * 3) % 7]).join('L')}Z"/>${tips.map((p) => { const [x, y] = p.split(' '); return `<circle cx="${x}" cy="${y}" r="7"/>`; }).join('')}<circle r="66"/><circle r="60" class="thin"/>`;
/** O brilho é o próprio traço, largo e transparente. Filtro em desenho que gira custa um repinte por quadro. */
const layer = (cls: string, marks: string): string => `<svg viewBox="-205 -205 410 410" class="${cls}"><g class="halo">${marks}</g>${marks}</svg>`;

/** Círculo mágico: um anel de runas e uma estrela de sete pontas, uma por mago, girando ao contrário. */
export function sigil(): HTMLElement {
  const el = h('div', { class: 'sigil', 'aria-hidden': 'true' });
  el.innerHTML = layer('turn-a', ring) + layer('turn-b', star);
  return el;
}
