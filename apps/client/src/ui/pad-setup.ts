import { sfx } from '../audio/sfx.ts';
import { type Bind, Capture, Down, East, L1, L2, L3, Left, type Layout, North, R1, R2, R3, Right, STD_BUTTONS, Select, South, Start, Up, West, guessLayout, sameBind } from '../input/pad-layout.ts';
import { ACTIONS, type Action, DEAD, type Pads } from '../input/pads.ts';
import { clear, h } from './dom.ts';
import { PadArt, actionGlyph, buttonName, glyph } from './glyph.ts';

interface Step { say: string; want: 'button' | 'stick'; button?: number; stick?: 0 | 1; axis?: 0 | 1 | 2 | 3; dx?: number; dy?: number; /** Controle sem isso pula sozinho. */ spare?: boolean }
const push = (n: number, say: string, spare = false): Step => ({ say, want: 'button', button: n, spare });
const STEPS: Step[] = [
  push(South, 'Aperte o botão de baixo (xis)'), push(East, 'Aperte o da direita (bola)'), push(West, 'Aperte o da esquerda (quadrado)'), push(North, 'Aperte o de cima (triângulo)'),
  push(L1, 'Aperte L1', true), push(R1, 'Aperte R1', true), push(L2, 'Aperte L2', true), push(R2, 'Aperte R2', true), push(Start, 'Aperte Start', true), push(Select, 'Aperte Select', true),
  { say: 'Direcional para a direita', want: 'button', button: Right, spare: true }, { say: 'Direcional para baixo', want: 'button', button: Down, spare: true },
  { say: 'Direcional para a esquerda', want: 'button', button: Left, spare: true }, { say: 'Direcional para cima', want: 'button', button: Up, spare: true },
  { say: 'Analógico esquerdo para a direita', want: 'stick', stick: 0, axis: 0, dx: 1, spare: true }, { say: 'Analógico esquerdo para baixo', want: 'stick', stick: 0, axis: 1, dy: 1, spare: true },
  { say: 'Analógico direito para a direita', want: 'stick', stick: 1, axis: 2, dx: 1, spare: true }, { say: 'Analógico direito para baixo', want: 'stick', stick: 1, axis: 3, dy: 1, spare: true },
];
const SPARE_S = 9;
const ANALOG = 'Aperte o botão Analog do controle (a luz acende) e tente de novo. Se ele não tiver, pule.';

/** A direção oposta de um direcional num eixo só, ou de um eixo comum, não precisa ser perguntada. */
export function deduce(lay: Layout, step: { button?: number }): Bind | null {
  const from = step.button === Left ? lay.buttons[Right] : step.button === Up ? lay.buttons[Down] : step.button === Down ? lay.buttons[Right] : null;
  if (!from) return null;
  if ('h' in from) return { h: from.h, d: step.button === Left ? 3 : step.button === Up ? 0 : 2 };
  if ('a' in from && step.button !== Down) return { a: from.a, s: from.s === 1 ? -1 : 1, r: from.r };
  return null;
}
const clash = (lay: Layout, got: Bind, skip: Step): boolean => lay.buttons.some((x, i) => i !== skip.button && sameBind(x, got)) || lay.axes.some((x, i) => i !== skip.axis && !!x && 'a' in x && 'a' in got && x.a === got.a);

/** Assistente: pede um comando por vez e guarda onde ele mora. */
export class PadWizard {
  readonly el: HTMLElement;
  private readonly art = new PadArt();
  private readonly title = h('p', { class: 'ask', 'data-testid': 'ask', 'aria-live': 'polite' });
  private readonly tip = h('p', { class: 'hint' });
  private readonly count = h('p', { class: 'small' });
  private readonly bar = h('i');
  private readonly skip: HTMLButtonElement;
  private readonly pads: Pads; private readonly index: number; private readonly done: (ok: boolean) => void;
  private lay: Layout = { buttons: Array<Bind | null>(STD_BUTTONS).fill(null), axes: [null, null, null, null] };
  private readonly guess: Layout | null;
  /** Conferindo um palpite: três comandos bastam se todos baterem. */
  private checking: Step[] | null = null;
  private at = 0; private clock = 0; private wait = 0; private cap: Capture; private over = false;

  constructor(pads: Pads, index: number, done: (ok: boolean) => void) {
    this.pads = pads; this.index = index; this.done = done;
    const pad = pads.pad(index)!; pads.captive = index; this.cap = new Capture(pad.raw); this.guess = guessLayout(pad.raw);
    if (this.guess) this.checking = STEPS.filter((s) => s.button === South || s.button === East || s.button === L1 || s.stick === 1);
    this.skip = h('button', { class: 'link', 'data-testid': 'skip', onclick: () => this.next(null) }, 'Não tem, pular');
    this.el = h('section', { class: 'screen center shade setup', role: 'dialog', 'aria-label': 'Configurar controle' }, h('h1', {}, 'Configurar controle'), h('p', { class: 'small', 'data-testid': 'padname' }, pad.name), this.art.el, this.title, h('div', { class: 'load' }, this.bar), this.tip, this.count,
      h('div', { class: 'row' }, h('button', { class: 'link', 'data-testid': 'redo', onclick: () => this.restart() }, 'Recomeçar'), this.skip, h('button', { class: 'link', 'data-back': '', onclick: () => this.finish(false) }, 'Agora não')));
    this.show();
  }
  private get steps(): Step[] { return this.checking ?? STEPS; }
  private restart(): void { this.checking = null; this.at = 0; this.lay = { buttons: Array<Bind | null>(STD_BUTTONS).fill(null), axes: [null, null, null, null] }; this.tip.textContent = ''; this.show(); }
  private show(): void {
    const s = this.steps[this.at]!; this.title.textContent = s.say; this.wait = 0; this.skip.disabled = !s.spare && !this.checking;
    this.count.textContent = this.checking ? `Conferindo ${this.at + 1} de ${this.steps.length}` : `${this.at + 1} de ${this.steps.length}`;
  }
  private next(got: Bind | null): void {
    const s = this.steps[this.at]!; this.tip.textContent = '';
    if (this.checking) {
      const want = s.button !== undefined ? this.guess!.buttons[s.button]! : this.guess!.axes[s.axis!]!;
      if (!got || !sameBind(want, got)) { this.restart(); this.tip.textContent = 'Este é diferente do que eu esperava. Vamos configurar botão por botão.'; return; }
      if (++this.at >= this.checking.length) { this.lay = this.guess!; this.save(); return; }
      this.show(); return;
    }
    if (s.button !== undefined) this.lay.buttons[s.button] = got; else this.lay.axes[s.axis!] = got;
    for (;;) {
      if (++this.at >= STEPS.length) { this.save(); return; }
      const n = STEPS[this.at]!, d = n.button !== undefined ? deduce(this.lay, n) : null;
      if (d) { this.lay.buttons[n.button!] = d; continue; }
      if (n.axis === 1 && !this.lay.axes[0]) continue;
      if (n.axis === 3 && !this.lay.axes[2]) continue;
      break;
    }
    this.show();
  }
  private save(): void {
    if (!this.lay.axes[2] || !this.lay.axes[3]) this.lay.axes[2] = this.lay.axes[3] = null;
    if (!this.lay.axes[0] || !this.lay.axes[1]) this.lay.axes[0] = this.lay.axes[1] = null;
    // Select e o clique dos analógicos não são perguntados; se sobrarem três botões na ordem de sempre, são eles.
    const used = new Set(this.lay.buttons.flatMap((x) => (x && 'b' in x ? [x.b] : []))), n = this.pads.pad(this.index)?.raw.buttons.length ?? 0;
    for (const [std, raw] of [[Select, 8], [L3, 10], [R3, 11]] as const) if (!this.lay.buttons[std] && !used.has(raw) && raw < n && n >= 12) this.lay.buttons[std] = { b: raw };
    this.pads.save(this.index, { layout: this.lay }); sfx('seal'); this.finish(true);
  }
  finish(ok: boolean): void { if (this.over) return; this.over = true; this.pads.captive = null; this.el.remove(); this.done(ok); }

  tick(dt: number): void {
    const pad = this.pads.pad(this.index); if (!pad) { this.finish(false); return; }
    this.clock += dt;
    const s = this.steps[this.at]!, got = this.cap.feed(pad.raw, s.want, this.clock * 1000);
    this.art.ask(s, this.clock);
    if (s.spare && !this.checking && !this.cap.pending) this.wait += dt;
    this.bar.style.width = s.spare && !this.checking ? `${(this.wait / SPARE_S) * 100}%` : '0';
    if (!got) { if (this.wait > SPARE_S) this.next(null); return; }
    if (!this.checking && s.want === 'stick' && !('a' in got)) { this.tip.textContent = ANALOG; this.wait = 0; sfx('omen'); return; }
    if (!this.checking && clash(this.lay, got, s)) { this.tip.textContent = s.want === 'stick' ? ANALOG : 'Esse já foi usado. Aperte outro ou pule.'; this.wait = 0; sfx('omen'); return; }
    sfx('rune'); this.next(got);
  }
}

const LABEL: Record<Action, string> = { basic: 'Atacar', skill1: 'Habilidade 1', skill2: 'Habilidade 2', move: 'Mobilidade', ult: 'Suprema', lock: 'Travar mira', pause: 'Pausa' };
const FAMILIES = [['ps', 'PlayStation'], ['xbox', 'Xbox'], ['nintendo', 'Nintendo'], ['num', 'Números']] as const;

/** Testar, trocar botões e ajustar um controle. */
export class PadScreen {
  readonly el: HTMLElement;
  private readonly art = new PadArt();
  private readonly live = h('p', { class: 'raw', 'data-testid': 'raw' });
  private readonly binds = h('div', { class: 'binds' });
  private readonly who = h('div', { class: 'levels', role: 'group', 'aria-label': 'Controles ligados' });
  private readonly icons = h('div', { class: 'levels', role: 'group', 'aria-label': 'Desenho dos botões' });
  private readonly say = h('p', { class: 'hint', role: 'status' });
  private readonly box = h('div', { class: 'padbox' });
  private readonly dead: HTMLInputElement; private readonly swap: HTMLInputElement;
  private readonly pads: Pads; private index: number | null; private known = ''; private asking: { act: Action; cap: Capture } | null = null; private clock = 0;
  private cal: { t: number; sum: number[]; n: number; far: number } | null = null;

  constructor(pads: Pads, index: number | null, on: { back(): void; wizard(i: number): void }) {
    this.pads = pads; this.index = index;
    this.dead = h('input', { type: 'range', min: '8', max: '50', oninput: () => { if (this.index !== null) pads.save(this.index, { dead: Number(this.dead.value) / 100 }); } });
    this.swap = h('input', { type: 'checkbox', onchange: () => { if (this.index !== null) { pads.save(this.index, { swap: this.swap.checked }); this.draw(); } } });
    const act = (label: string, id: string, f: (i: number) => void): HTMLElement => h('button', { class: 'link', 'data-testid': id, onclick: () => { sfx('ui'); if (this.index !== null) f(this.index); } }, label);
    this.box.append(this.art.el, this.live, this.binds, h('div', { class: 'padopts' }, this.icons, h('label', {}, h('span', {}, 'Zona morta'), this.dead), h('label', {}, h('span', {}, 'Inverter confirmar e voltar'), this.swap),
      act('Analógico puxando? Calibrar', 'calibrate', () => { this.cal = { t: 0, sum: [0, 0, 0, 0], n: 0, far: 0 }; this.say.textContent = 'Solte os analógicos…'; }), act('Configurar do zero', 'wizard', (i) => on.wizard(i)),
      act('Voltar ao padrão', 'padreset', (i) => { pads.forget(i); this.draw(); if (!pads.pad(i)?.ready) on.wizard(i); }), act('Copiar diagnóstico', 'diag', (i) => { this.copy(i); })));
    this.el = h('section', { class: 'screen shade padscreen' }, h('h1', {}, 'Controle'), this.who, this.box, this.say, h('button', { class: 'main', 'data-testid': 'padback', 'data-back': 'tecla', onclick: () => { pads.captive = null; on.back(); } }, 'Voltar'));
    this.draw();
  }
  /** Tudo o que ajuda a entender um controle que não funcionou. Nada além do controle e do navegador. */
  static report(pads: Pads, i: number): string {
    const p = pads.pad(i); if (!p) return '';
    return JSON.stringify({ id: p.raw.id, indice: i, mapeamento: p.raw.mapping || '(vazio)', botoes: p.raw.buttons.map((b) => Number(b.value.toFixed(2))), eixos: p.raw.axes.map((a) => Number(a.toFixed(3))), perfil: p.profile, navegador: navigator.userAgent }, null, 1);
  }
  private copy(i: number): void {
    const text = PadScreen.report(this.pads, i), fail = (): void => { const t = h('textarea', { class: 'diag', readonly: true, 'data-testid': 'diagtext' }); t.value = text; this.say.replaceChildren('Copie daqui com Ctrl+C:', t); t.focus(); t.select(); };
    if (!navigator.clipboard) { fail(); return; }
    navigator.clipboard.writeText(text).then(() => { this.say.textContent = 'Diagnóstico copiado.'; }, fail);
  }
  draw(): void {
    const { pads } = this; if (!pads.pad(this.index)) this.index = pads.list[0]?.index ?? null;
    const pad = pads.pad(this.index); this.known = pads.list.map((p) => `${p.index}${p.key}${p.ready}`).join();
    clear(this.who); for (const p of pads.list) this.who.append(h('button', { class: p === pad ? 'on' : '', 'data-pad': String(p.index), onclick: () => { this.index = p.index; this.draw(); } }, `${p.index + 1}. ${p.name}`));
    this.box.hidden = !pad;
    if (!pad) { this.say.textContent = 'Nenhum controle. Ligue um e aperte qualquer botão: o navegador só o enxerga depois disso.'; return; }
    if (this.say.textContent?.startsWith('Nenhum')) this.say.textContent = '';
    clear(this.icons); for (const [f, name] of FAMILIES) this.icons.append(h('button', { class: pad.family === f ? 'on' : '', 'data-family': f, 'aria-pressed': String(pad.family === f), onclick: () => { pads.save(pad.index, { icons: f }); sfx('ui'); this.draw(); this.icons.querySelector<HTMLElement>(`[data-family=${f}]`)?.focus(); } }, name));
    clear(this.binds); for (const act of ACTIONS) this.binds.append(h('button', { 'data-action': act, onclick: () => this.ask(act) }, h('span', {}, LABEL[act]), h('span', { class: 'keyset' }, ...(pads.binds(pad)[act].length ? pads.binds(pad)[act].map((i) => glyph(pad, i)) : [actionGlyph(pads, pad, act)]))));
    this.dead.value = String(Math.round((pad.profile.dead ?? DEAD) * 100)); this.swap.checked = !!pad.profile.swap;
  }
  private ask(act: Action): void { const pad = this.pads.pad(this.index); if (!pad?.ready) return; sfx('ui'); this.pads.captive = pad.index; this.asking = { act, cap: new Capture(stdRaw(pad)) }; this.say.textContent = `${LABEL[act]}: aperte o novo botão`; }
  /** Cada botão faz uma coisa só: quem estava nele fica com o que sobrou. */
  private bind(act: Action, i: number): void {
    const pad = this.pads.pad(this.index)!, old = structuredClone(this.pads.binds(pad)), had = ACTIONS.find((a) => a !== act && old[a].includes(i));
    if (had) { old[had] = old[had].filter((x) => x !== i); if (!old[had].length) old[had] = old[act].filter((x) => x !== i).slice(0, 1); }
    old[act] = [i]; this.pads.save(pad.index, { binds: old }); this.say.textContent = `${LABEL[act]} agora é ${buttonName(pad, i)}.`; this.draw(); this.binds.querySelector<HTMLElement>(`[data-action=${act}]`)?.focus();
  }
  tick(dt: number): void {
    this.clock += dt;
    if (this.pads.list.map((p) => `${p.index}${p.key}${p.ready}`).join() !== this.known) this.draw();
    const pad = this.pads.pad(this.index); if (!pad) { if (this.asking) { this.asking = null; this.pads.captive = null; } return; }
    this.art.show(pad.std.buttons, pad.std.axes);
    const raw = pad.raw; this.live.textContent = `${raw.mapping === 'standard' ? 'Padrão' : pad.ready ? 'Configurado' : 'Sem configuração'} · botões ${raw.buttons.flatMap((x, i) => (x.pressed || x.value > 0.1 ? [i] : [])).join(' ') || '-'} · eixos ${raw.axes.map((v) => v.toFixed(1)).join(' ')}`;
    if (this.asking) { const got = this.asking.cap.feed(stdRaw(pad), 'button', this.clock * 1000); if (got && 'b' in got) { const { act } = this.asking; this.asking = null; this.pads.captive = null; if (got.b < 12) this.bind(act, got.b); } }
    if (this.cal) {
      const c = this.cal; c.t += dt; if (c.t < 0.6) return;
      const plain = pad.std.axes.map((v, i) => v + (pad.profile.center?.[i] ?? 0)); plain.forEach((v, i) => { c.sum[i]! += v; }); c.n++;
      c.far = Math.max(c.far, ...plain.map((v, i) => Math.abs(v - c.sum[i]! / c.n)));
      if (c.t > 1.6) { const center = c.sum.map((v) => Number((v / c.n).toFixed(3))), bad = center.some((v) => Math.abs(v) > 0.45); this.cal = null; if (!bad) this.pads.save(pad.index, { center, dead: Math.min(0.5, Math.max(DEAD, c.far + 0.1)) }); this.say.textContent = bad ? 'O analógico está longe demais do centro. Solte e tente de novo.' : 'Centro calibrado.'; this.draw(); }
    }
  }
}
const stdRaw = (pad: { raw: { id: string; index: number; mapping: string; connected: boolean }; std: { buttons: number[] } }): ConstructorParameters<typeof Capture>[0] => ({ ...pad.raw, buttons: pad.std.buttons.map((v) => ({ pressed: v > 0.5, value: v })), axes: [] });
