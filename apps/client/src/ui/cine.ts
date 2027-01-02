import type { MageId } from '@bm/sim';
import { sfx } from '../audio/sfx.ts';
import { ATLAS, type Assets, FOES, POSTERS, type SpriteMeta } from '../render/assets.ts';
import { type AnvilPose, drawAnvil } from '../render/bigorna.ts';
import { type Pose, type Sheet, drawMor } from '../render/mor.ts';
import { type CroPose, drawChrono } from '../render/cronometro.ts';
import { type UrsPose, drawUrsao } from '../render/ursao.ts';
import { type DynPose, drawDynamo } from '../render/dinamo.ts';
import { type ShipPose, drawShip } from '../render/quebra-gelo.ts';
import { drain } from '../render/mage-view.ts';
import { calm, settings } from '../settings.ts';
import { h } from './dom.ts';
import { type Voice, voiceColor, voiceMark } from './voices.ts';

type G = CanvasRenderingContext2D;
/** Largura e altura dos panoramas de `tools/art/scenes.ts`. */
export const PAN_W = 760, PAN_H = 400;
const TYPE = 38, AGAIN = 2.4;

export interface Title { at: number; until: number; kicker?: string; name: string; sub?: string; /** `lado` deixa o centro livre para um cartaz. */ place?: 'centro' | 'lado' | 'baixo'; color?: string }
export interface Shot {
  secs: number;
  draw(c: Cine, t: number): void;
  /** Falas: segundo em que entra, texto, segundo em que sai e quem fala. Sem ninguém, é o narrador. Onde o texto diz `{nome}`, entra o que a pessoa escreveu em "Seu nome"; `unnamed` é a fala de quem não escreveu. */
  lines?: readonly (readonly [at: number, text: string, until: number, who?: Voice, unnamed?: string])[];
  cues?: readonly (readonly [at: number, run: () => void])[];
  title?: Title;
  /** Tela de outro tamanho, em pontos, inteira e sem as tarjas: é como a imagem de 2017 aparece ponto por ponto. */
  size?: readonly [w: number, h: number];
  fadeIn?: number; fadeOut?: number;
  /** Começa outra parte de uma cena comprida: pular leva até aqui, e não ao fim. */ part?: true;
}
interface Puppet { k?: 1 | 2; flip?: boolean; tint?: string; tk?: number }
export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
export const span = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));
export const ease = (k: number): number => k * k * (3 - 2 * k);
export const mixn = (a: number, b: number, k: number): number => a + (b - a) * k;
/** Acaso fixo: o mesmo índice dá sempre o mesmo número. */
export const rnd = (i: number): number => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/** Letras por segundo de quem lê sem pressa, com a cena acontecendo ao fundo. */
const PACE = 17;
/** Quanto um plano precisa ser esticado para cada frase ficar na tela o tempo de ser lida. 1 é "já cabe". */
export const stretch = (shot: Shot): number => Math.max(1, ...(shot.lines ?? []).map(([at, text, until], i, all) => text.length / PACE / (Math.min(until, shot.secs, all[i + 1]?.[0] ?? Infinity) - at)));
/** O plano no ritmo da leitura: imagem, som e texto esticam juntos, então nada sai de sincronia. */
export function paced(shot: Shot): Shot {
  const k = stretch(shot); if (k === 1) return shot;
  return { ...shot, secs: shot.secs * k, draw: (c, t) => shot.draw(c, t / k), ...(shot.lines && { lines: shot.lines.map(([at, text, until, who]) => [at * k, text, until * k, who] as const) }), ...(shot.cues && { cues: shot.cues.map(([at, run]) => [at * k, run] as const) }), ...(shot.title && { title: { ...shot.title, at: shot.title.at * k, until: shot.title.until * k } }) };
}
/** As falas com o nome de quem joga no lugar de `{nome}`, ou na versão sem nome. */
export function named(shot: Shot, name: string): Shot { return shot.lines?.some(([, text]) => text.includes('{nome}')) ? { ...shot, lines: shot.lines.map(([at, text, until, who, unnamed]) => [at, name.trim() || unnamed === undefined ? text.replaceAll('{nome}', () => name.trim()) : unnamed, until, who] as const) } : shot; }

/**
 * Toca uma sequência de planos por cima do jogo parado. Cada plano é função do tempo, então dá para pular, repetir e gravar.
 * Pular pede dois toques: quem ainda martelava o ataque não perde a cena sem querer.
 */
export class Cine {
  readonly el: HTMLElement;
  readonly assets: Assets;
  W = 640; H = 360;
  g: G;
  private readonly canvas = h('canvas', { 'aria-hidden': 'true' });
  private readonly line = h('p', { class: 'fala', role: 'status' });
  private readonly card = h('div', { class: 'letreiro' });
  private readonly hint = h('button', { class: 'link pular', 'data-testid': 'skip', onclick: (e: Event) => { e.stopPropagation(); this.skip(); } }, 'Pular');
  private readonly shots: readonly Shot[];
  private readonly onEnd: () => void;
  private readonly fit: () => void;
  private i = 0; private t = 0; private jolt = 0; private asked = 0; private done = false; private shown = ''; private said = 0; private titled = false; private sized = false; private mark: HTMLElement | undefined;

  /** `name`: em dupla, é o de quem joga com o Necromante. */
  constructor(assets: Assets, shots: readonly Shot[], onEnd: () => void, name = settings.name) {
    this.assets = assets; this.shots = shots.map((s) => paced(named(s, name))); this.onEnd = onEnd; this.g = this.canvas.getContext('2d')!;
    this.el = h('section', { class: 'screen cine', onclick: () => this.press() }, this.canvas, h('i', { class: 'tarja alto' }), h('i', { class: 'tarja baixo' }), this.card, this.line, this.hint);
    this.fit = () => {
      const dpr = Math.min(3, devicePixelRatio || 1), pw = innerWidth * dpr, ph = innerHeight * dpr;
      let k = Math.max(1, Math.floor(ph / 340)); if (pw / k > PAN_W) k = Math.ceil(pw / PAN_W);
      this.canvas.width = this.W = Math.ceil(pw / k); this.canvas.height = this.H = Math.ceil(ph / k);
    };
    this.fit(); addEventListener('resize', this.fit);
  }
  get over(): boolean { return this.done; }
  /** Um toque avisa; o segundo pula. */
  press(): void { if (this.asked > 0) { this.skip(); return; } this.asked = AGAIN; this.hint.textContent = 'De novo para pular'; this.hint.classList.add('sim'); }
  /** Some sem avisar: outra tela assumiu. */
  drop(): void { this.done = true; removeEventListener('resize', this.fit); this.el.remove(); }
  /** Pula até a próxima parte, ou até o fim. */
  private skip(): void { const next = this.shots.findIndex((s, i) => i > this.i && s.part); if (next < 0) { this.end(); return; } this.turn(next); this.asked = 0; this.hint.textContent = 'Pular'; this.hint.classList.remove('sim'); }
  private turn(i: number): void { this.t = 0; this.i = i; this.shown = ''; this.said = 0; this.titled = false; this.line.textContent = ''; this.card.replaceChildren(); }
  end(): void { if (this.done) return; this.done = true; removeEventListener('resize', this.fit); this.el.remove(); this.onEnd(); }

  tick(dt: number): void {
    if (this.done) return;
    const shot = this.shots[this.i]; if (!shot) { this.end(); return; }
    const from = this.t; this.t += dt;
    for (const [at, run] of shot.cues ?? []) if (from <= at && this.t > at) run();
    if (this.asked > 0 && (this.asked -= dt) <= 0) { this.hint.textContent = 'Pular'; this.hint.classList.remove('sim'); }
    this.jolt = Math.max(0, this.jolt - dt * 1.7);
    this.speak(shot); this.letter(shot); this.paint(shot);
    if (this.t >= shot.secs) { this.turn(this.i + 1); if (this.i >= this.shots.length) this.end(); }
  }
  private speak(s: Shot): void {
    const now = s.lines?.find(([at, , until]) => this.t >= at && this.t < until), who = now?.[3], text = (now?.[1] ?? '').replace(who ? /^— / : /^$/, '').replaceAll(' --', '\u00a0-\u2060-'); // o símbolo faz o papel do travessão, e a fala cortada não se parte entre duas linhas
    if (text !== this.shown) { this.shown = text; this.said = 0; this.line.textContent = ''; this.line.className = who ? 'fala dita' : 'fala'; this.line.style.setProperty('--voz', who ? voiceColor(who) : ''); this.mark = who && voiceMark(who); }
    if (!now) return;
    const n = calm() ? text.length : Math.min(text.length, Math.floor((this.t - now[0]) * TYPE));
    if (n !== this.said) { if (Math.floor(n / 3) !== Math.floor(this.said / 3)) sfx('type'); this.said = n; this.line.replaceChildren(...(this.mark ? [this.mark] : []), h('span', {}, text.slice(0, n)), h('span', { class: 'resto' }, text.slice(n))); }
  }
  private letter({ title: l }: Shot): void {
    const on = !!l && this.t >= l.at && this.t < l.until; if (on === this.titled) return;
    this.titled = on; this.card.className = `letreiro ${l?.place ?? 'centro'} ${on ? 'on' : ''}`;
    if (on && l) { this.card.style.setProperty('--c', l.color ?? '#b9a6ff'); this.card.replaceChildren(...(l.kicker ? [h('span', {}, l.kicker)] : []), h('strong', {}, l.name), ...(l.sub ? [h('em', {}, l.sub)] : [])); }
  }
  /** Troca a tela quando o plano pede outro tamanho, e devolve a de sempre depois. */
  private room(size: Shot['size']): void {
    if (size ? this.W === size[0] && this.H === size[1] : !this.sized) return;
    this.sized = !!size; if (size) { this.canvas.width = this.W = size[0]; this.canvas.height = this.H = size[1]; } else this.fit();
    this.canvas.style.objectFit = size ? 'contain' : ''; this.el.classList.toggle('inteira', !!size);
  }
  private paint(s: Shot): void {
    this.room(s.size); const { g, W, H } = this;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; g.fillStyle = '#040309'; g.fillRect(0, 0, W, H);
    g.save(); if (this.jolt > 0 && settings.shake && !calm()) g.translate(Math.round(Math.sin(this.t * 83) * this.jolt ** 2 * 9), Math.round(Math.cos(this.t * 71) * this.jolt ** 2 * 7));
    s.draw(this, this.t); g.restore();
    const a = 1 - Math.min(span(this.t, 0, s.fadeIn ?? 0.5), 1 - span(this.t, s.secs - (s.fadeOut ?? 0.4), s.secs));
    if (a > 0) { g.globalAlpha = a; g.fillStyle = '#040309'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }

  // ---- ferramentas dos planos
  shake(v: number): void { this.jolt = Math.max(this.jolt, v); }
  /** Um clarão por vez, nunca branco cheio. */
  flash(k: number, c = '#ffffff'): void { if (k <= 0) return; const { g } = this; g.save(); g.globalAlpha = k * (calm() ? 0.15 : 0.6); g.fillStyle = c; g.fillRect(-40, -40, this.W + 80, this.H + 80); g.restore(); }
  /** Camada de panorama. `x` em pontos do desenho; o pé dela encosta no pé da tela. */
  layer(name: string, x: number, y = 0): void { const img = this.assets.extra(`cena_${name}`); if (img) this.g.drawImage(img, Math.round(-Math.max(0, Math.min(PAN_W - this.W, x))), Math.round(this.H - PAN_H + y)); }
  sprite(sheet: string, m: SpriteMeta | undefined, f: number, x: number, y: number, o: { k?: number; flip?: boolean; tint?: string; tk?: number; alpha?: number; /** Tira a cor, de 0 a 1. */ gray?: number } = {}): void {
    const img = sheet === 'props' ? this.assets.props : this.assets.extra(m?.s ?? sheet); if (!img || !m) return;
    this.stamp(img, m.x + (Math.floor(f) % m.n) * m.w, m.y, m.w, m.h, m.ax, m.ay, x, y, o);
  }
  foe(name: string, f: number, x: number, y: number, o: Parameters<Cine['sprite']>[5] = {}): void { this.sprite('foes', FOES[name], f, x, y, o); }
  /** O Lenhador-Mor em pose: `k` 1 no tamanho da luta, 2 em close. `tk` escurece ou clareia o corpo inteiro. */
  mor(p: Pose, x: number, y: number, o: Puppet = {}, inside?: () => void): void { this.puppet((c, sheet) => drawMor(c, sheet, p, inside), x, y, o, 'mor_tronco'); }
  /** A Bigorna em pose, nas mesmas medidas. */
  anvil(p: AnvilPose, x: number, y: number, o: Puppet = {}): void { this.puppet((c, sheet) => drawAnvil(c, sheet, p), x, y, o, 'big_corpo'); }
  /** O Quebra-Gelo em pose, com a linha da água em `y`. */
  ship(p: ShipPose, x: number, y: number, o: Puppet = {}): void { this.puppet((c, sheet) => drawShip(c, sheet, p), x, y, o, 'nau_proa'); }
  /** O Dínamo em pose, com as rodas em `y`. */
  dynamo(p: DynPose, x: number, y: number, o: Puppet = {}): void { this.puppet((c, sheet) => drawDynamo(c, sheet, p), x, y, o, 'din_estator'); }
  /** O Cronômetro em pose, com os pés em `y`. */
  chrono(p: CroPose, x: number, y: number, o: Puppet = {}): void { this.puppet((c, sheet) => drawChrono(c, sheet, p), x, y, o, 'cro_corpo'); }
  /** O Ursão em pose, com o chão em `y`. `arms` tira os braços; `hide`, na pose, tira o resto. */
  bear(p: UrsPose, x: number, y: number, o: Omit<Puppet, 'k'> & { k?: number; arms?: 'todos' | 'nenhum' } = {}): void { const img = this.assets.extra('ursao'); if (img) this.puppet((c) => drawUrsao(c, { img, meta: ATLAS.ursao, k: 1 }, p, o.arms), x, y, o, '', img); }
  private puppet(draw: (c: G, sheet: Sheet) => void, x: number, y: number, o: Omit<Puppet, 'k'> & { k?: number }, body: string, own?: HTMLImageElement): void {
    const { g, tmp } = this, k = o.k ?? 1, img = own ?? this.assets.extra(k === 2 ? POSTERS[body]!.s! : 'foes'); if (!img) return;
    const sheet = { img, meta: k === 2 ? POSTERS : FOES, k }, on = (c: G): void => { c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(o.flip ? -k : k, k); draw(c, sheet); c.restore(); };
    if (!o.tint) { on(g); return; }
    if (tmp.width < this.W || tmp.height < this.H) { tmp.width = Math.max(tmp.width, this.W); tmp.height = Math.max(tmp.height, this.H); }
    const t = tmp.getContext('2d')!; t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1; t.imageSmoothingEnabled = false; t.clearRect(0, 0, tmp.width, tmp.height); on(t);
    t.globalCompositeOperation = 'source-atop'; t.globalAlpha = o.tk ?? 1; t.fillStyle = o.tint; t.fillRect(0, 0, tmp.width, tmp.height); g.drawImage(tmp, 0, 0, this.W, this.H, 0, 0, this.W, this.H);
  }
  /** Mago, de lado (`dir` 2), de frente (0) ou de costas (4). Sai da folha das cenas, com o cajado em pé na mão. `arena` pede o desenho da luta, com o cajado na mira; é também o que aparece nas poses que a folha das cenas não tem. */
  mage(kind: MageId, anim: keyof typeof ATLAS.anims, f: number, x: number, y: number, o: Parameters<Cine['sprite']>[5] & { dir?: number; mad?: boolean; arena?: boolean } = {}): void {
    const F = ATLAS.frame, a = ATLAS.anims[anim], dir = o.dir ?? 2, n = Math.floor(f) % a.n, { cols, of } = ATLAS.actors, act = o.arena ? undefined : (of as Record<string, { s: string; n: Record<string, number>; small: number }>)[o.mad && kind === 'nivea' ? 'nivea_brava' : kind], at = act?.n[`${anim}${dir}`], own = act && at !== undefined ? this.assets.extra(act.s) : null;
    if (act && at !== undefined && own) {
      const q = at + n, k = o.k ?? 1, s = k > 1.3 ? 2 : 1, c = cols * (2 / s); // de longe, o tamanho do jogo; de perto, o dobro dos pontos
      this.stamp(own, (q % c) * F * s, Math.floor(q / c) * F * s + (s > 1 ? 0 : act.small), F * s, F * s, ATLAS.footX * s, ATLAS.footY * s, x, y, { ...o, k: k / s }); return;
    }
    const img = (o.mad && kind === 'nivea' && this.assets.mage('nivea_brava')) || this.assets.mage(kind); if (!img) return;
    const aimed = ATLAS.aimed.includes(anim), i = (anim === 'victory' ? ATLAS.victoryAt : aimed ? (dir * 3 + 1) * ATLAS.perAim : ATLAS.turnedAt + dir * ATLAS.perDir) + a.at + n;
    this.stamp(img, (i % ATLAS.cols) * F, Math.floor(i / ATLAS.cols) * F, F, F, ATLAS.footX, ATLAS.footY, x, y, o);
  }
  /** Cartaz, pela cintura para cima ou inteiro. Parado (`idle`), ou no quadro `f` de outro gesto do cartaz. */
  poster(kind: MageId, f: number, x: number, y: number, o: Parameters<Cine['sprite']>[5] & { anim?: keyof typeof ATLAS.big.anims } = {}): void {
    const { big } = ATLAS, C = ATLAS.frame * big.scale, a = big.anims[o.anim ?? 'idle'], i = a.at + (Math.floor(f) % a.n);
    this.stamp(this.assets.big[kind], (i % big.cols) * C, Math.floor(i / big.cols) * C, C, C, ATLAS.footX * big.scale, ATLAS.footY * big.scale, x, y, o);
  }
  private readonly tmp = document.createElement('canvas');
  private stamp(img: HTMLImageElement, sx: number, sy: number, w: number, hh: number, ax: number, ay: number, x: number, y: number, o: { k?: number; flip?: boolean; tint?: string; tk?: number; alpha?: number; gray?: number }): void {
    const { g } = this; let src: CanvasImageSource = img;
    if (o.tint) {
      const { tmp } = this; if (tmp.width < w || tmp.height < hh) { tmp.width = Math.max(tmp.width, w); tmp.height = Math.max(tmp.height, hh); }
      const t = tmp.getContext('2d')!; t.globalCompositeOperation = 'copy'; t.globalAlpha = 1; t.drawImage(img, sx, sy, w, hh, 0, 0, w, hh); if (o.gray) drain(t, img, sx, sy, w, hh, o.gray); t.globalCompositeOperation = 'source-atop'; t.globalAlpha = o.tk ?? 1; t.fillStyle = o.tint; t.fillRect(0, 0, w, hh); src = tmp; sx = sy = 0;
    }
    g.save(); g.globalAlpha *= o.alpha ?? 1; g.translate(Math.round(x), Math.round(y)); const k = o.k ?? 1; g.scale(o.flip ? -k : k, k); g.drawImage(src, sx, sy, w, hh, -ax, -ay, w, hh); g.restore();
  }
  /** Luz em degraus, com cara de pixel. */
  glow(x: number, y: number, r: number, c: string, k = 1): void { if (r <= 0) return; const { g } = this; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = c; for (let i = 1; i <= 6; i++) { g.globalAlpha = k * 0.11; g.beginPath(); g.arc(x, y, (r * i) / 6, 0, 7); g.fill(); } g.restore(); }
  dot(x: number, y: number, s: number, c: string, a = 1): void { const { g } = this, was = g.globalAlpha; g.globalAlpha = was * clamp01(a); g.fillStyle = c; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), Math.ceil(s), Math.ceil(s)); g.globalAlpha = was; }
  /** Almas que sobem de uma faixa, em laço. */
  souls(t: number, n: number, x0: number, x1: number, y: number, up: number, c: readonly string[] = ['#ffffff', '#c4e4ff', '#6fb7ff']): void { for (let i = 0; i < n; i++) { const q = (t * (0.16 + rnd(i) * 0.2) + rnd(i + 40)) % 1; this.dot(mixn(x0, x1, rnd(i + 90)) + Math.sin(t * 1.4 + i) * 9, y - q * up, 2 + rnd(i + 7) * 3 * (1 - q), c[i % c.length]!, Math.sin(q * Math.PI)); } }
}
