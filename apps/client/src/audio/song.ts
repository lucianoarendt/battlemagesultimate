import { ARRANGEMENTS, type Arrangement, CHORDS, LENGTH, type Note, SONG, hertz, midi, voiceOf } from './score.ts';

/**
 * A banda que toca `score.ts`: flauta com sopro de voz, coro, harpa, sinos, baixo e tambores, tudo sintetizado.
 * As notas são agendadas aos poucos, então a volta da música não tem emenda.
 * Não depende da página: aceita qualquer contexto de áudio, inclusive o que desenha fora do tempo real (tools/listen.ts).
 */
const LEAD = voiceOf('lead'), CHOIR = voiceOf('choir'), BELLS = voiceOf('bells');
const BARS = SONG.flatMap((s) => s.chords.map((chord) => ({ chord, section: s.name })));

/** Compassos em que a flauta toca. */
const SONG_BARS = new Set([...LEAD].flatMap(([i, [, len]]) => [Math.floor(i / 6), Math.floor((i + len - 1) / 6)]));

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

export const FAMILIES = ['flauta', 'coro', 'harpa', 'baixo', 'sinos', 'tambores'] as const;
export type Family = (typeof FAMILIES)[number];
/** A mixagem: o sopro (flauta e coro) manda; a corda só marca o chão por baixo. */
const MIX: Record<Family, number> = { flauta: 1.05, coro: 1.36, harpa: 0.32, baixo: 0.72, sinos: 0.76, tambores: 0.76 };

export class Song {
  /** A melodia sai por um caminho só dela, para o resto nunca a cobrir (e para dar para medir). */
  readonly lead: GainNode; readonly back: GainNode;
  /** Cada família passa pelo seu volume: é aqui que se mexe na mixagem, e aqui que `tools/listen.ts` mede. */
  readonly parts: Record<Family, GainNode>;
  private readonly ctx: BaseAudioContext;
  private readonly how: Arrangement;
  private readonly noise: AudioBuffer;
  private readonly outs: [GainNode, GainNode];
  private readonly always: AudioScheduledSourceNode[] = [];
  private readonly flute: { pitch: AudioParam[]; level: AudioParam; breath: AudioParam; vibrato: AudioParam }[];
  private readonly mouth: GainNode;
  private readonly drum: GainNode;
  /** A harpa passa por um abafador, para não brilhar. */
  private readonly felt: BiquadFilterNode;
  /** Próxima colcheia a agendar e quando ela toca. */
  private step = 0; private at: number;

  constructor(ctx: BaseAudioContext, dry: AudioNode, wet: AudioNode, noise: AudioBuffer, how: Arrangement, start: number, fadeIn: number) {
    this.ctx = ctx; this.how = how; this.noise = noise; this.at = start + 0.3;
    this.outs = [ctx.createGain(), ctx.createGain()]; this.outs[0].connect(dry); this.outs[1].connect(wet);
    for (const f of this.outs) { f.gain.setValueAtTime(0, start); f.gain.linearRampToValueAtTime(1, start + fadeIn); }
    this.lead = this.bus(0.92, 0.34); this.back = this.bus(0.78, 0.38); this.drum = this.bus(0.85, 0.34);
    const part = (f: Family, to: AudioNode): GainNode => { const g = ctx.createGain(); g.gain.value = MIX[f]; g.connect(to); return g; };
    this.parts = { flauta: part('flauta', this.lead), coro: part('coro', this.back), harpa: part('harpa', this.back), baixo: part('baixo', this.back), sinos: part('sinos', this.back), tambores: part('tambores', this.drum) };
    this.felt = filter(ctx, 'lowpass', 0.5, 1000); this.felt.connect(this.parts.harpa);
    // Coro de homens: todas as vozes passam pela mesma boca, um "o" fechado.
    this.mouth = ctx.createGain();
    for (const [f, q, g] of [[400, 2.4, 1], [780, 6, 0.42], [2400, 8, 0.06]] as const) { const b = filter(ctx, 'bandpass', q, f), a = ctx.createGain(); a.gain.value = g; this.mouth.connect(b).connect(a).connect(this.parts.coro); }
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
    o.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.24, 0.1, 0.03, 0.01])));
    level.gain.value = breath.gain.value = depth.gain.value = 0; wob.frequency.value = 4.3;
    wob.connect(depth).connect(o.detune); o.connect(level).connect(this.parts.flauta); this.source(start).connect(band).connect(breath).connect(this.parts.flauta);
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
    const { how } = this, e = how.eighth, n = Math.floor(i / 6), bar = BARS[n]!, chord = CHORDS[bar.chord]!, k = i % 6, sung = SONG_BARS.has(n), calm = bar.section === 'intro' || bar.section === 'respiro', full = bar.section === 'ponte' || bar.section === 'final';
    const lead = LEAD.get(i), choir = CHOIR.get(i), bell = BELLS.get(i);
    if (lead) { const tied = LEAD.has(i + lead[1]); this.blow(0, lead, t, 0.15, 0, tied); this.blow(1, lead, t, bar.section === 'final' ? 0.052 : 0.042, -1, tied); }
    if (choir) this.sing(this.hz(choir[0]), t, choir[1] * e, 0.12 * how.choir);
    if (bell) this.bell(this.hz(bell[0], -1), t, 0.075 * how.bells);
    if (k === 0) {
      // Acorde aberto: a terça sobe uma oitava, para o grave não embolar
      chord.forEach((name, v) => this.sing(this.hz(name, v === 1 ? 1 : 0), t, 6 * e, (full ? 0.08 : 0.055) * how.choir));
      if (!how.drums) this.bass(this.low(bar.chord), t, 6 * e, 0.12);
      if (bar.section !== BARS[(n + BARS.length - 1) % BARS.length]!.section) this.bell(this.hz('D3'), t, 0.07 * how.bells); // o sino grande abre cada parte
    }
    // Harpa: sobe devagar pelo acorde.
    const [root, third, fifth] = chord, up = [[root, 0], [fifth, 0], [root, 1], [third, 1], [root, 1], [fifth, 0]] as const, [name, octave] = up[k]!;
    // Onde a flauta canta, a harpa só marca o compasso; nos vazios, deixa duas notas.
    if (k === 0 || (k === 3 && !sung)) this.pluck(this.hz(name, octave), t, (k === 0 ? 0.36 : 0.25) * how.harp, k % 2 ? 0.35 : -0.35);
    if (how.drums) this.fight(k, n, bar.chord, t, calm ? 0.45 : full ? 1 : 0.8);
  }

  /** O baixo do acorde. Nos acordes de tensão ele fica preso no ré: é o pedal que segura a música no escuro. */
  private low(chord: string): number {
    let f = this.hz(chord === 'Eb' || chord === 'Gm' || chord === 'Bb' ? 'D3' : CHORDS[chord]![0], -1);
    while (f < 44) f *= 2; // abaixo disso só treme
    return f;
  }

  private blow(who: 0 | 1, [name, len]: Note, t: number, v: number, octave: number, tied: boolean): void {
    const p = this.flute[who]!, f = this.hz(name, octave), d = len * this.how.eighth;
    for (const x of p.pitch) x.setTargetAtTime(f, t - 0.012, 0.018); // escorrega de uma nota à outra
    p.level.setTargetAtTime(v, t, 0.045); p.level.setTargetAtTime(v * 0.78, t + d * 0.45, d * 0.3); p.level.setTargetAtTime(tied ? v * 0.45 : 0, t + d - 0.04, tied ? 0.03 : 0.09); // ligada à próxima, só respira; antes de pausa, apaga
    p.breath.setTargetAtTime(v * 1.9, t, 0.03); p.breath.setTargetAtTime(v * 0.9, t + 0.1, 0.09); p.breath.setTargetAtTime(0, t + d - 0.03, 0.05);
    p.vibrato.setTargetAtTime(0, t, 0.02); if (len > 1) p.vibrato.setTargetAtTime(13, t + Math.min(0.4, d * 0.4), 0.2);
  }
  /** Um volume que nasce em zero: o padrão é 1, e a primeira amostra escaparia como um estalo. */
  private silent(): GainNode { const g = this.ctx.createGain(); g.gain.value = 0; return g; }
  private sing(f: number, t: number, len: number, v: number): void {
    const s = this.ctx.createBufferSource(), g = this.silent(), soft = Math.min(0.6, len * 0.35); s.buffer = voice(this.ctx); s.loop = true; s.playbackRate.value = f / VOICE_HZ;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + soft); g.gain.setValueAtTime(v, t + len - soft * 0.4); g.gain.linearRampToValueAtTime(0, t + len + 0.35);
    s.connect(g).connect(this.mouth); s.start(t, Math.random() * 4); s.stop(t + len + 0.4);
  }
  private pluck(f: number, t: number, v: number, pan: number): void {
    const s = this.ctx.createBufferSource(), g = this.silent(), p = this.ctx.createStereoPanner(); s.buffer = harpString(this.ctx); s.playbackRate.value = f / VOICE_HZ; p.pan.value = pan;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.028); g.gain.setTargetAtTime(0, t + 0.7, 0.4); s.connect(g).connect(p).connect(this.felt); s.start(t); s.stop(t + 2.3);
  }
  /** Sino de igreja: a nota, a oitava de baixo que fica e a terça menor que dá o tom triste. */
  private bell(f: number, t: number, v: number): void {
    for (const [ratio, k, d] of [[0.5, 0.5, 5], [1, 1, 4], [1.189, 0.28, 2.4], [2, 0.45, 2.2], [2.74, 0.16, 1.2]] as const) this.hum(f * ratio, t, d, v * k, 0.012, this.parts.sinos);
  }
  private hum(f: number, t: number, d: number, v: number, attack: number, to: AudioNode, type: OscillatorType = 'sine'): OscillatorNode {
    const o = this.ctx.createOscillator(), g = this.silent(); o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(v * 0.002, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.02);
    o.connect(g).connect(to); o.start(t); o.stop(t + d + 0.03);
    return o;
  }
  /** Baixo soprado, como um tubo de órgão: cresce, sustenta e some. Nada de dedo na corda. */
  private bass(f: number, t: number, d: number, v: number): void {
    for (const [k, w, type] of [[1, 0.62, 'sine'], [2, 0.24, 'triangle']] as const) {
      const o = this.ctx.createOscillator(), g = this.silent(), soft = Math.min(0.22, d * 0.25); o.type = type; o.frequency.value = f * k;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * w, t + soft); g.gain.setValueAtTime(v * w, t + d * 0.7); g.gain.linearRampToValueAtTime(0, t + d + 0.12);
      o.connect(g).connect(this.parts.baixo); o.start(t); o.stop(t + d + 0.15);
    }
  }
  /** Tambores em meio tempo, a cada dois compassos: um golpe fundo, a resposta mais longe e muito espaço. O peso vem daí, não da pressa. */
  private fight(k: number, bar: number, chord: string, t: number, much: number): void {
    const v = this.how.drums * much, odd = bar % 2 === 1, e = this.how.eighth;
    const skin = (at: number, f: number, g: number, d: number): void => { this.hum(f, at, d, g, 0.006, this.parts.tambores).frequency.exponentialRampToValueAtTime(f * 0.5, at + d * 0.4); this.thud(at, f * 4, g * 0.5); };
    if (!odd && k === 0) skin(t, 104, 0.5 * v, 0.9);
    if (odd && k === 0) skin(t, 128, 0.36 * v, 0.7);
    if (odd && k === 5) skin(t, 100, 0.22 * v, 0.6);
    if (bar % 4 === 3 && k === 3 && much > 0.5) { skin(t, 112, 0.24 * v, 0.6); skin(t + e, 104, 0.3 * v, 0.6); }
    const low = this.low(chord);
    if (k === 0) this.bass(low, t, 4 * e, 0.13); if (k === 4) this.bass(low, t, 2 * e, 0.08);
  }
  /** O couro do tambor: ruído abafado, que se ouve até em caixa pequena. */
  private thud(t: number, f: number, v: number): void {
    const s = this.ctx.createBufferSource(), b = filter(this.ctx, 'lowpass', 0.8, f), a = this.silent(); s.buffer = this.noise;
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.004); a.gain.setTargetAtTime(0, t + 0.01, 0.06); s.connect(b).connect(a).connect(this.parts.tambores); s.start(t, Math.random() * 4); s.stop(t + 0.5);
  }

  /** Some em `seconds` e solta os nós. */
  stop(now: number, seconds: number): void {
    for (const f of this.outs) { f.gain.cancelScheduledValues(now); f.gain.setValueAtTime(f.gain.value, now); f.gain.linearRampToValueAtTime(0, now + seconds); }
    for (const s of this.always) s.stop(now + seconds + 0.1);
    this.always[0]!.onended = () => { for (const f of this.outs) f.disconnect(); };
  }
}
export const arrangement = (index: number): Arrangement => ARRANGEMENTS[index % ARRANGEMENTS.length]!;
