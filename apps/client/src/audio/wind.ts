/**
 * A música do jogo: um vento que canta. Tudo é sintetizado e agendado aos poucos, então não existe arquivo nem volta de loop.
 * Não depende da página: aceita qualquer contexto de áudio, inclusive o que desenha fora do tempo real (tools/listen.ts).
 */
export interface Mood {
  /** Nota mais grave da harmonia, em Hz. */ root: number;
  scale: readonly number[];
  /** Grau de cada acorde; cada um dura dois compassos de quatro tempos. */ chords: readonly number[];
  beat: number;
  /** De 0 (calmo) a 1 (luta): tambores, baixo pulsante e melodia mais cheia. */ tension: number;
  bells: number;
  /** Brilho do vento, em Hz. */ air: number;
}
const DORIAN = [0, 2, 3, 5, 7, 9, 10], AEOLIAN = [0, 2, 3, 5, 7, 8, 10], PHRYGIAN = [0, 1, 3, 5, 7, 8, 10], HIJAZ = [0, 1, 4, 5, 7, 8, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11];
export const MOODS: readonly Mood[] = [
  { root: 73.4, scale: AEOLIAN, chords: [0, 5, 2, 6], beat: 1.05, tension: 0, bells: 0.5, air: 620 },
  { root: 73.4, scale: DORIAN, chords: [0, 3, 5, 6], beat: 0.7, tension: 0.6, bells: 0.4, air: 760 },
  { root: 65.4, scale: PHRYGIAN, chords: [0, 1, 5, 1], beat: 0.78, tension: 0.55, bells: 0.6, air: 460 },
  { root: 69.3, scale: HIJAZ, chords: [0, 1, 0, 6], beat: 0.6, tension: 1, bells: 0.15, air: 560 },
  { root: 82.4, scale: LYDIAN, chords: [0, 1, 5, 4], beat: 0.82, tension: 0.5, bells: 1, air: 1050 },
];
/** Melodia de 32 tempos: [tempo, grau, duração]. As duas estrofes se alternam. */
const VERSES: readonly (readonly [number, number, number])[][] = [
  [[0, 4, 3], [3, 5, 1], [4, 4, 2.5], [7, 2, 1], [8, 7, 3], [11, 6, 1], [12, 5, 3.5], [16, 6, 2], [18, 4, 1], [19, 5, 1], [20, 4, 3.5], [24, 3, 2], [26, 4, 1], [27, 3, 1], [28, 1, 3.5]],
  [[0, 7, 4], [4, 8, 1], [5, 7, 1], [6, 4, 2], [8, 9, 3], [11, 8, 1], [12, 7, 3.5], [17, 6, 1], [18, 9, 2.5], [21, 8, 1], [22, 6, 2], [24, 8, 3], [27, 6, 1], [28, 4, 1.5], [30, 1, 1.8]],
];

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

export class Wind {
  private readonly ctx: BaseAudioContext;
  private readonly mood: Mood;
  private readonly noise: AudioBuffer;
  private readonly dry: GainNode; private readonly wet: GainNode;
  private readonly fade: [GainNode, GainNode];
  private readonly always: AudioScheduledSourceNode[] = [];
  private readonly song: { band: BiquadFilterNode; tone: OscillatorNode; level: GainNode; pure: GainNode; ratio: number }[] = [];
  private readonly gust: GainNode; private readonly breath: BiquadFilterNode;
  /** Próximo tempo a agendar e quando ele toca. */
  private beat = 0; private at: number;

  constructor(ctx: BaseAudioContext, dry: AudioNode, wet: AudioNode, noise: AudioBuffer, mood: Mood, start: number, fadeIn: number) {
    this.ctx = ctx; this.mood = mood; this.noise = noise; this.at = start + 0.6;
    this.dry = ctx.createGain(); this.wet = ctx.createGain(); this.fade = [this.dry, this.wet];
    this.dry.connect(dry); this.wet.connect(wet);
    for (const f of this.fade) { f.gain.setValueAtTime(0, start); f.gain.linearRampToValueAtTime(1, start + fadeIn); }

    // Sopro de fundo, que nunca para.
    this.breath = filter(ctx, 'lowpass', 0.8, mood.air * 0.6);
    this.gust = ctx.createGain(); this.gust.gain.value = 0.05;
    this.hiss(start).connect(this.breath).connect(this.gust); this.send(this.gust, 0.7, 0.6);
    // A voz do vento: o mesmo sopro passando por frestas afinadas, com um fio de tom puro por dentro.
    for (const [ratio, q, pan] of [[1, 46, -0.15], [2, 60, 0.3]] as const) {
      const f = this.pitch(4, 2) * ratio, band = filter(ctx, 'bandpass', q, f), band2 = filter(ctx, 'bandpass', q * 0.5, f), level = ctx.createGain(), pure = ctx.createGain(), tone = ctx.createOscillator(), wobble = ctx.createOscillator(), depth = ctx.createGain(), p = ctx.createStereoPanner();
      level.gain.value = pure.gain.value = 0; p.pan.value = pan;
      tone.frequency.value = f;
      wobble.frequency.value = 4.6 + ratio * 0.3; depth.gain.value = f * 0.006;
      wobble.connect(depth); depth.connect(tone.frequency); depth.connect(band.frequency); depth.connect(band2.frequency);
      this.hiss(start).connect(band).connect(band2).connect(level).connect(p); tone.connect(pure).connect(p);
      this.send(p, 0.5, 0.85);
      tone.start(start); wobble.start(start); this.always.push(tone, wobble);
      this.song.push({ band, tone, level, pure, ratio }, { band: band2, tone, level, pure, ratio });
    }
  }

  private hiss(start: number): AudioBufferSourceNode {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(start, Math.random() * 3); this.always.push(s);
    return s;
  }
  private send(from: AudioNode, dry: number, wet: number): void {
    const a = this.ctx.createGain(), b = this.ctx.createGain(); a.gain.value = dry; b.gain.value = wet;
    from.connect(a).connect(this.dry); from.connect(b).connect(this.wet);
  }
  private pitch(degree: number, octave: number): number {
    const { scale, root } = this.mood, n = scale.length, o = Math.floor(degree / n);
    return root * 2 ** ((scale[((degree % n) + n) % n]! + 12 * (o + octave)) / 12);
  }

  /** Agenda tudo que começa antes de `until`. Chame de novo antes de chegar lá. */
  schedule(until: number): void {
    const { mood } = this;
    // A aba dormiu: recomeça a contar daqui, sem despejar as notas atrasadas.
    if (this.at < this.ctx.currentTime) this.at = this.ctx.currentTime + 0.1;
    for (; this.at < until; this.at += mood.beat, this.beat++) {
      const t = this.at, i = this.beat % 32, turn = Math.floor(this.beat / 32), chord = mood.chords[Math.floor(i / 8)]!;
      if (i % 8 === 0) { this.choir(chord, t, mood.beat * 8); this.swell(t, mood.beat * 8); }
      // Uma volta em cada quatro é só vento e coro.
      if (turn % 4 !== 3 || mood.tension > 0.8) for (const [b, d, len] of VERSES[turn % 2]!) if (Math.floor(b) === i) this.sing(d, t + (b - i) * mood.beat, len * mood.beat);
      if (Math.random() < mood.bells * (i % 2 ? 0.1 : 0.34)) this.bell(chord + [0, 2, 4, 7][Math.floor(Math.random() * 4)]!, t + Math.random() * mood.beat * 0.5);
      if (mood.tension) this.pulse(i, chord, t);
    }
  }

  private swell(t: number, len: number): void {
    const { air } = this.mood, peak = 0.04 + Math.random() * 0.045;
    this.gust.gain.setTargetAtTime(peak, t, len * 0.22); this.gust.gain.setTargetAtTime(0.03, t + len * 0.55, len * 0.18);
    this.breath.frequency.setTargetAtTime(air * (0.8 + Math.random() * 0.7), t, len * 0.25); this.breath.frequency.setTargetAtTime(air * 0.5, t + len * 0.55, len * 0.2);
  }
  private sing(degree: number, t: number, len: number): void {
    const f = this.pitch(degree, 2);
    this.song.forEach((v, k) => {
      // Desliza de uma nota para a outra, como assobio.
      v.band.frequency.setTargetAtTime(f * v.ratio, t, 0.09);
      if (k % 2) return;
      v.tone.frequency.setTargetAtTime(f * v.ratio, t, 0.09);
      const loud = v.ratio === 1 ? 1 : 0.42;
      v.level.gain.setTargetAtTime(6 * loud, t, 0.22); v.level.gain.setTargetAtTime(0.25, t + len * 0.72, len * 0.16 + 0.1);
      v.pure.gain.setTargetAtTime(0.1 * loud * loud, t, 0.3); v.pure.gain.setTargetAtTime(0.004, t + len * 0.7, len * 0.14 + 0.1);
    });
  }
  /** Vozes sem palavra: ondas ricas passadas pelas ressonâncias de um "u" que se abre em "a". */
  private choir(chord: number, t: number, len: number): void {
    const { ctx } = this, mix = ctx.createGain(), end = t + len + 1.6, vol = 0.05;
    mix.gain.setValueAtTime(0, t); mix.gain.linearRampToValueAtTime(vol, t + len * 0.36); mix.gain.setValueAtTime(vol, t + len * 0.72); mix.gain.linearRampToValueAtTime(0, end);
    const throat = ctx.createGain();
    for (const [from, to, q, g] of [[330, 660, 5, 1], [760, 1100, 7, 0.5], [2500, 2700, 9, 0.13]] as const) {
      const b = filter(ctx, 'bandpass', q, from), a = ctx.createGain(); a.gain.value = g * 2.2;
      b.frequency.setValueAtTime(from, t); b.frequency.linearRampToValueAtTime(to, t + len * 0.5); b.frequency.linearRampToValueAtTime(from, end);
      throat.connect(b).connect(a).connect(mix);
    }
    this.send(mix, 0.55, 0.9);
    [[0, 1], [4, 1], [2, 2], [7, 1], [4, 2]].forEach(([d, o], i) => {
      const f = this.pitch(chord + d!, o!), pan = ctx.createStereoPanner(); pan.pan.value = (i - 2) * 0.35; pan.connect(throat);
      const v = ctx.createBufferSource(); v.buffer = voice(ctx); v.loop = true; v.playbackRate.value = f / VOICE_HZ; v.connect(pan); v.start(t, Math.random() * 4); v.stop(end + 0.05);
    });
    // Baixo do coro
    const low = ctx.createOscillator(), g = ctx.createGain(); low.frequency.value = this.pitch(chord, 0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 1.2); g.gain.setValueAtTime(0.05, t + len - 0.4); g.gain.linearRampToValueAtTime(0, end);
    low.connect(g); this.send(g, 0.9, 0.2); low.start(t); low.stop(end + 0.05);
  }
  private bell(degree: number, t: number): void {
    const { ctx } = this, f = this.pitch(degree, 3), pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.4 - 0.7;
    for (const [ratio, v, d] of [[1, 0.045, 4.2], [2.76, 0.016, 2.4], [5.4, 0.007, 1.2]] as const) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * ratio;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.00005, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.03);
      o.connect(g).connect(pan); o.start(t); o.stop(t + d + 0.05);
    }
    this.send(pan, 0.45, 1);
  }
  /** Na luta: tambor de couro longe e um baixo que caminha. */
  private pulse(i: number, chord: number, t: number): void {
    const { ctx, mood } = this, k = mood.tension;
    const drum = (at: number, v: number): void => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(105, at); o.frequency.exponentialRampToValueAtTime(46, at + 0.16);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, at + 0.7); g.gain.linearRampToValueAtTime(0, at + 0.75);
      o.connect(g); this.send(g, 0.9, 0.35); o.start(at); o.stop(at + 0.8);
    };
    const m = i % 4, half = mood.beat / 2;
    if (m === 0) drum(t, 0.34 * (0.6 + k * 0.4)); if (m === 1) drum(t + half, 0.17 * k); if (m === 2) drum(t, 0.2 * (0.5 + k * 0.5)); if (m === 3 && k > 0.8) { drum(t + half, 0.2); drum(t + half * 1.5, 0.14); }
    for (const [off, d, v] of [[0, 0, 1], [half, m === 3 ? 4 : 0, 0.6]] as const) {
      const at = t + off, o = ctx.createOscillator(), low = filter(ctx, 'lowpass', 1, 130), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = this.pitch(chord + d, 1);
      low.frequency.setValueAtTime(180 + 420 * k, at); low.frequency.exponentialRampToValueAtTime(130, at + half * 0.9);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.075 * k * v, at + 0.02); g.gain.linearRampToValueAtTime(0, at + half * 0.92);
      o.connect(low).connect(g); this.send(g, 0.8, 0.25); o.start(at); o.stop(at + half);
    }
  }

  /** Some em `seconds` e solta os nós. */
  stop(now: number, seconds: number): void {
    for (const f of this.fade) { f.gain.cancelScheduledValues(now); f.gain.setValueAtTime(f.gain.value, now); f.gain.linearRampToValueAtTime(0, now + seconds); }
    for (const s of this.always) s.stop(now + seconds + 0.1);
    this.always[0]!.onended = () => { for (const f of this.fade) f.disconnect(); };
  }
}
