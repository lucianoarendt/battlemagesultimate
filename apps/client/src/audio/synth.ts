import { settings } from '../settings.ts';
import { hall, whiteNoise } from './song.ts';

let ac: AudioContext | null = null;
let sfxBus: GainNode, musicBus: GainNode, musicWet: GainNode, noiseBuf: AudioBuffer, veils: BiquadFilterNode[] = [];
const OPEN = 20000; let muffled = false;

/** O navegador só libera som depois de um gesto. */
export function unlockAudio(): void {
  if (!ac) {
    ac = new AudioContext();
    const comp = ac.createDynamicsCompressor();
    comp.connect(ac.destination);
    sfxBus = ac.createGain(); musicBus = ac.createGain();
    const veil = (): BiquadFilterNode => { const f = ac!.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = muffled ? 420 : OPEN; return f; };
    const dryVeil = veil(), wetVeil = veil(); veils = [dryVeil, wetVeil];
    sfxBus.connect(comp); musicBus.connect(dryVeil).connect(comp);
    // Um salão só: a música mora nele e os efeitos deixam um rastro.
    const room = hall(ac), trail = ac.createGain(); musicWet = ac.createGain(); trail.gain.value = 0.16;
    sfxBus.connect(trail).connect(room); musicWet.connect(wetVeil).connect(room); room.connect(comp);
    noiseBuf = whiteNoise(ac);
    applyVolume();
  }
  if (ac.state === 'suspended') void ac.resume();
}
/** O celular foi para o bolso: silêncio até voltar. */
export function restAudio(on: boolean): void { if (on) void ac?.suspend(); else if (ac) void ac.resume(); }
/** Tempo parado: a música fica atrás de um vidro. Os efeitos de quem se move continuam nítidos. */
export function muffle(on: boolean): void {
  if (on === muffled) return;
  muffled = on; if (ac) for (const f of veils) { f.frequency.cancelScheduledValues(ac.currentTime); f.frequency.setTargetAtTime(on ? 420 : OPEN, ac.currentTime, on ? 0.09 : 0.03); }
}
/** Só apertaram botões de controle até aqui, e o navegador ainda não liberou o som. */
export const audioBlocked = (): boolean => ac?.state === 'suspended';
export function applyVolume(): void {
  if (!ac) return;
  sfxBus.gain.value = settings.muted ? 0 : settings.sound * 0.6;
  musicBus.gain.value = musicWet.gain.value = settings.muted ? 0 : settings.music * 1.1;
}
export const audioTime = (): number | null => (ac?.state === 'running' ? ac.currentTime : null);

/** Para a música: contexto, saída seca, saída com eco e um ruído pronto. Nulo até o som ser liberado. */
export const musicOut = (): { ac: AudioContext; dry: AudioNode; wet: AudioNode; noise: AudioBuffer } | null => (ac?.state === 'running' ? { ac, dry: musicBus, wet: musicWet, noise: noiseBuf } : null);

/** Atraso, em segundos, somado a tudo que tocar dentro de `play`. */
let delay = 0;
export function later(seconds: number, play: () => void): void { delay += seconds; try { play(); } finally { delay -= seconds; } }

export interface Tone { f: number; to?: number; d: number; type?: OscillatorType; v?: number; at?: number; attack?: number; pan?: number }
export interface Noise { f: number; to?: number; d: number; q?: number; v?: number; at?: number; kind?: BiquadFilterType; pan?: number }

function envelope(t0: number, d: number, v: number, attack: number, pan: number): GainNode {
  const g = ac!.createGain(), p = ac!.createStereoPanner();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(attack + 0.01, d));
  p.pan.value = pan;
  g.connect(p).connect(sfxBus);
  return g;
}
export function tone(o: Tone): void {
  if (!ac || ac.state !== 'running' || settings.muted) return;
  const t0 = ac.currentTime + delay + (o.at ?? 0), osc = ac.createOscillator();
  osc.type = o.type ?? 'square';
  osc.frequency.setValueAtTime(o.f, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + o.d);
  osc.connect(envelope(t0, o.d, o.v ?? 0.2, o.attack ?? 0.005, o.pan ?? 0));
  osc.start(t0); osc.stop(t0 + o.d + 0.05);
}
export function noise(o: Noise): void {
  if (!ac || ac.state !== 'running' || settings.muted) return;
  const t0 = ac.currentTime + delay + (o.at ?? 0), src = ac.createBufferSource(), fl = ac.createBiquadFilter();
  src.buffer = noiseBuf; src.loop = true;
  fl.type = o.kind ?? 'lowpass'; fl.Q.value = o.q ?? 1;
  fl.frequency.setValueAtTime(o.f, t0);
  if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t0 + o.d);
  src.connect(fl).connect(envelope(t0, o.d, o.v ?? 0.3, 0.004, o.pan ?? 0));
  src.start(t0, Math.random() * 0.5); src.stop(t0 + o.d + 0.05);
}
