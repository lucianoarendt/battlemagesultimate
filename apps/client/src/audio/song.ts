import { ARRANGEMENTS, type Arrangement, CHORDS, LENGTH, type Note, SONG, hertz, midi, voiceOf } from './score.ts';

/**
 * A banda que toca `score.ts`: flauta com sopro de voz, coro, harpa, sinos, baixo e tambores, tudo sintetizado.
 * As notas são agendadas aos poucos, então a volta da música não tem emenda.
 * Não depende da página: aceita qualquer contexto de áudio, inclusive o que desenha fora do tempo real (tools/listen.ts).
 */
const LEAD = voiceOf('lead'), CHOIR = voiceOf('choir'), BELLS = voiceOf('bells');
const BARS = SONG.flatMap((s) => s.chords.map((chord) => ({ chord, section: s.name })));

export function whiteNoise(ctx: BaseAudioContext, seconds = 5): AudioBuffer {
  const b = ctx.createBuffer(1, Math.round(ctx.sampleRate * seconds), ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
/** Duas vozes quase juntas, com vibrato, em volta de 220 Hz. Tudo fecha um número inteiro de ciclos, então repete sem emenda. */
const VOICE_HZ = 220, voices = new WeakMap<BaseAudioContext, AudioBuffer>();
function voice(ctx: BaseAudioContext): AudioBuffer {
  let b = voices.get(ctx);
  if (b) return b;
  const rate = 24000, secs = 4, n = rate * secs, wave = new Float32Array(2048);
  for (let h = 1; h <= 22; h++) for (let i = 0; i < 2048; i++) wave[i]! += Math.sin((2 * Math.PI * h * i) / 2048) / h * 0.6;
  b = ctx.createBuffer(1, n, rate); const d = b.getChannelData(0);
  for (const [cycles, wobbles, phase] of [[VOICE_HZ * secs - 3, 18, 0], [VOICE_HZ * secs + 3, 21, 700]] as const) for (let i = 0; i < n; i++) {
    const x = (cycles * i / n + 0.18 * Math.sin((2 * Math.PI * wobbles * i) / n)) * 2048 + phase + 2048, k = Math.floor(x), a = wave[k & 2047]!;
    d[i]! += a + (wave[(k + 1) & 2047]! - a) * (x - k);
  }
  voices.set(ctx, b);
  return b;
}
/** Filtro que muda de afinação em passos de 3 ms: recalcular a cada amostra custaria várias vezes mais e soa igual. */
function filter(ctx: BaseAudioContext, type: BiquadFilterType, q: number, f: number): BiquadFilterNode {
  const b = ctx.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.value = f; b.frequency.automationRate = 'k-rate';
  return b;
}
/** Salão enorme: ruído que escurece enquanto morre. */
export function hall(ctx: BaseAudioContext, seconds = 3.4): ConvolverNode {
  const n = Math.round(ctx.sampleRate * seconds), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let low = 0;
    for (let i = 0; i < n; i++) { const t = i / n; low += ((Math.random() * 2 - 1) - low) * (0.55 * (1 - t) ** 2 + 0.05); d[i] = low * Math.min(1, i / (ctx.sampleRate * 0.03)) * Math.exp(-4.2 * t) * (1 - t); }
  }
  const node = ctx.createConvolver(); node.buffer = b;
  return node;
}

/** Uma corda de harpa em 220 Hz: um estalo de ruído que dá voltas e amacia (Karplus-Strong). */
const strings = new WeakMap<BaseAudioContext, AudioBuffer>();
function harpString(ctx: BaseAudioContext): AudioBuffer {
  let b = strings.get(ctx);
  if (b) return b;
  const N = 200, rate = Math.round(VOICE_HZ * (N + 0.5)), n = Math.round(rate * 2.4); b = ctx.createBuffer(1, n, rate);
  const d = b.getChannelData(0), ring = Float32Array.from({ length: N }, () => Math.random() * 2 - 1);
  let mean = 0; for (const x of ring) mean += x / N;
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < N; i++) ring[i] = (ring[i]! - mean + ring[(i + 1) % N]! - mean) / 2 + mean;
  for (let i = 0; i < n; i++) { const k = i % N, x = ring[k]!; d[i] = (x - mean) * Math.min(1, (n - i) / 4000); ring[k] = ((x - mean + ring[(k + 1) % N]! - mean) / 2) * 0.998 + mean; }
  strings.set(ctx, b);
  return b;
}

export class Song {
  /** A melodia sai por um caminho só dela, para o resto nunca a cobrir (e para dar para medir). */
  readonly lead: GainNode; readonly back: GainNode;
  private readonly ctx: BaseAudioContext;
  private readonly how: Arrangement;
  private readonly noise: AudioBuffer;
  private readonly outs: [GainNode, GainNode];
  private readonly always: AudioScheduledSourceNode[] = [];
  private readonly flute: { pitch: AudioParam[]; level: AudioParam; breath: AudioParam; vibrato: AudioParam }[];
  private readonly mouth: GainNode;
  private readonly drum: GainNode;
  /** Próxima colcheia a agendar e quando ela toca. */
  private step = 0; private at: number;

  constructor(ctx: BaseAudioContext, dry: AudioNode, wet: AudioNode, noise: AudioBuffer, how: Arrangement, start: number, fadeIn: number) {
    this.ctx = ctx; this.how = how; this.noise = noise; this.at = start + 0.3;
    this.outs = [ctx.createGain(), ctx.createGain()]; this.outs[0].connect(dry); this.outs[1].connect(wet);
    for (const f of this.outs) { f.gain.setValueAtTime(0, start); f.gain.linearRampToValueAtTime(1, start + fadeIn); }
    this.lead = this.bus(0.85, 0.42); this.back = this.bus(0.7, 0.5); this.drum = this.bus(0.95, 0.2);
    // Coro: todas as vozes passam pela mesma boca, um "a" escuro.
    this.mouth = ctx.createGain();
    for (const [f, q, g] of [[520, 3, 1], [950, 6, 0.5], [2600, 8, 0.12]] as const) { const b = filter(ctx, 'bandpass', q, f), a = ctx.createGain(); a.gain.value = g; this.mouth.connect(b).connect(a).connect(this.back); }
    // Um fio de vento, só para o silêncio nunca ser seco.
    const air = this.source(start), low = filter(ctx, 'bandpass', 0.7, 420), g = ctx.createGain(); g.gain.value = 0.012; air.connect(low).connect(g).connect(this.back);
    this.flute = [this.pipe(start), this.pipe(start)];
  }

  private bus(dry: number, wet: number): GainNode {
    const g = this.ctx.createGain(), a = this.ctx.createGain(), b = this.ctx.createGain(); a.gain.value = dry; b.gain.value = wet;
    g.connect(a).connect(this.outs[0]); g.connect(b).connect(this.outs[1]);
    return g;
  }
  private source(start: number): AudioBufferSourceNode {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(start, Math.random() * 3); this.always.push(s);
    return s;
  }
  /** Flauta: poucos harmônicos, vibrato que chega depois do ataque e o sopro afinado na mesma nota. */
  private pipe(start: number): Song['flute'][number] {
    const { ctx } = this, o = ctx.createOscillator(), level = ctx.createGain(), wob = ctx.createOscillator(), depth = ctx.createGain(), band = filter(ctx, 'bandpass', 9, 600), breath = ctx.createGain();
    o.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.3, 0.16, 0.05, 0.02])));
    level.gain.value = breath.gain.value = depth.gain.value = 0; wob.frequency.value = 5.1;
    wob.connect(depth).connect(o.detune); o.connect(level).connect(this.lead); this.source(start).connect(band).connect(breath).connect(this.lead);
    o.start(start); wob.start(start); this.always.push(o, wob);
    return { pitch: [o.frequency, band.frequency], level: level.gain, breath: breath.gain, vibrato: depth.gain };
  }
  private hz(name: string, octave = 0): number { return hertz(midi(name) + this.how.shift + 12 * octave); }

  /** Agenda tudo que começa antes de `until`. Chame de novo antes de chegar lá. */
  schedule(until: number): void {
    // A aba dormiu: segue daqui, sem despejar as notas atrasadas.
    if (this.at < this.ctx.currentTime) this.at = this.ctx.currentTime + 0.1;
    for (; this.at < until; this.at += this.how.eighth, this.step++) this.play(this.step % LENGTH, this.at);
  }
  private play(i: number, t: number): void {
    const { how } = this, e = how.eighth, bar = BARS[Math.floor(i / 6)]!, chord = CHORDS[bar.chord]!, k = i % 6, calm = bar.section === 'intro' || bar.section === 'respiro', full = bar.section === 'ponte' || bar.section === 'final';
    const lead = LEAD.get(i), choir = CHOIR.get(i), bell = BELLS.get(i);
    if (lead) { const tied = LEAD.has(i + lead[1]); this.blow(0, lead, t, 0.15, 0, tied); if (bar.section === 'final') this.blow(1, lead, t, 0.055, -1, tied && BARS[Math.floor((i + lead[1]) / 6)]?.section === 'final'); }
    if (choir) this.sing(this.hz(choir[0]), t, choir[1] * e, 0.1 * how.choir);
    if (bell) this.bell(this.hz(bell[0]), t, 0.06 * how.bells);
    if (k === 0) {
      chord.forEach((n, v) => this.sing(this.hz(n, v ? 0 : 1), t, 6 * e, (full ? 0.075 : 0.05) * how.choir));
      if (!how.drums) this.bass(this.hz(chord[0], -1), t, 6 * e, 0.17);
    }
    // Harpa: sobe e desce o acorde, uma nota por colcheia.
    const [root, third, fifth] = chord, up = [[root, 0], [fifth, 0], [root, 1], [third, 1], [root, 1], [fifth, 0]] as const, [name, octave] = up[k]!;
    this.pluck(this.hz(name, octave), t, (k === 0 ? 0.3 : 0.2) * how.harp, k % 2 ? 0.35 : -0.35);
    if (how.drums) this.fight(k, Math.floor(i / 6), chord, t, calm ? 0.45 : full ? 1 : 0.8);
  }

  private blow(who: 0 | 1, [name, len]: Note, t: number, v: number, octave: number, tied: boolean): void {
    const p = this.flute[who]!, f = this.hz(name, octave), d = len * this.how.eighth;
    for (const x of p.pitch) x.setTargetAtTime(f, t - 0.012, 0.018); // escorrega de uma nota à outra
    p.level.setTargetAtTime(v, t, 0.03); p.level.setTargetAtTime(v * 0.78, t + d * 0.45, d * 0.3); p.level.setTargetAtTime(tied ? v * 0.45 : 0, t + d - 0.04, tied ? 0.03 : 0.09); // ligada à próxima, só respira; antes de pausa, apaga
    p.breath.setTargetAtTime(v * 1.5, t, 0.012); p.breath.setTargetAtTime(v * 0.55, t + 0.06, 0.06); p.breath.setTargetAtTime(0, t + d - 0.03, 0.05);
    p.vibrato.setTargetAtTime(0, t, 0.02); if (len > 1) p.vibrato.setTargetAtTime(16, t + Math.min(0.24, d * 0.35), 0.12);
  }
  /** Um volume que nasce em zero: o padrão é 1, e a primeira amostra escaparia como um estalo. */
  private silent(): GainNode { const g = this.ctx.createGain(); g.gain.value = 0; return g; }
  private sing(f: number, t: number, len: number, v: number): void {
    const s = this.ctx.createBufferSource(), g = this.silent(), soft = Math.min(0.35, len * 0.3); s.buffer = voice(this.ctx); s.loop = true; s.playbackRate.value = f / VOICE_HZ;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + soft); g.gain.setValueAtTime(v, t + len - soft * 0.4); g.gain.linearRampToValueAtTime(0, t + len + 0.35);
    s.connect(g).connect(this.mouth); s.start(t, Math.random() * 4); s.stop(t + len + 0.4);
  }
  private pluck(f: number, t: number, v: number, pan: number): void {
    const s = this.ctx.createBufferSource(), g = this.silent(), p = this.ctx.createStereoPanner(); s.buffer = harpString(this.ctx); s.playbackRate.value = f / VOICE_HZ; p.pan.value = pan;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.setTargetAtTime(0, t + 0.5, 0.35); s.connect(g).connect(p).connect(this.back); s.start(t); s.stop(t + 2);
  }
  private bell(f: number, t: number, v: number): void {
    for (const [ratio, k, d] of [[1, 1, 2.6], [2.76, 0.3, 1.4], [5.4, 0.12, 0.7]] as const) this.hum(f * ratio, t, d, v * k, 0.006, this.back);
  }
  private hum(f: number, t: number, d: number, v: number, attack: number, to: AudioNode, type: OscillatorType = 'sine'): OscillatorNode {
    const o = this.ctx.createOscillator(), g = this.silent(); o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(v * 0.002, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.02);
    o.connect(g).connect(to); o.start(t); o.stop(t + d + 0.03);
    return o;
  }
  private bass(f: number, t: number, d: number, v: number): void { this.hum(f, t, d, v, 0.03, this.back); this.hum(f * 2, t, d * 0.8, v * 0.3, 0.02, this.back, 'triangle'); }
  /** Percussão de couro e baixo marcado: 1 e 4 são os passos, o resto empurra. */
  private fight(k: number, bar: number, chord: readonly [string, string, string], t: number, much: number): void {
    const v = this.how.drums * much, last = bar % 4 === 3;
    const skin = (at: number, f: number, g: number): void => { this.hum(f, at, 0.42, g, 0.004, this.drum).frequency.exponentialRampToValueAtTime(f * 0.45, at + 0.2); };
    const brush = (g: number): void => { const s = this.ctx.createBufferSource(), b = filter(this.ctx, 'highpass', 0.7, 5200), a = this.silent(); s.buffer = this.noise; a.gain.setValueAtTime(g, t); a.gain.setTargetAtTime(0, t + 0.005, 0.025); s.connect(b).connect(a).connect(this.drum); s.start(t, Math.random() * 4); s.stop(t + 0.15); };
    if (k === 0) skin(t, 118, 0.5 * v); if (k === 3) skin(t, 150, 0.34 * v); if (k === 5) skin(t, 176, 0.17 * v);
    if (last && k > 2 && much > 0.5) skin(t + this.how.eighth / 2, 190 - k * 8, 0.2 * v);
    brush((k % 3 ? 0.035 : 0.07) * v);
    if (k === 0) this.bass(this.hz(chord[0], -1), t, 2.6 * this.how.eighth, 0.24); if (k === 3) this.bass(this.hz(chord[0], -1), t, 1.7 * this.how.eighth, 0.18); if (k === 5) this.bass(this.hz(chord[2], -1), t, this.how.eighth, 0.15);
  }

  /** Some em `seconds` e solta os nós. */
  stop(now: number, seconds: number): void {
    for (const f of this.outs) { f.gain.cancelScheduledValues(now); f.gain.setValueAtTime(f.gain.value, now); f.gain.linearRampToValueAtTime(0, now + seconds); }
    for (const s of this.always) s.stop(now + seconds + 0.1);
    this.always[0]!.onended = () => { for (const f of this.outs) f.disconnect(); };
  }
}
export const arrangement = (index: number): Arrangement => ARRANGEMENTS[index % ARRANGEMENTS.length]!;
