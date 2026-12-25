import { settings } from '../settings.ts';

let ac: AudioContext | null = null;
let sfxBus: GainNode, musicBus: GainNode, noiseBuf: AudioBuffer;

/** O navegador só libera som depois de um gesto. */
export function unlockAudio(): void {
  if (!ac) {
    ac = new AudioContext();
    const comp = ac.createDynamicsCompressor();
    comp.connect(ac.destination);
    sfxBus = ac.createGain(); musicBus = ac.createGain();
    sfxBus.connect(comp); musicBus.connect(comp);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applyVolume();
  }
  if (ac.state === 'suspended') void ac.resume();
}
export function applyVolume(): void {
  if (!ac) return;
  sfxBus.gain.value = settings.muted ? 0 : settings.sound * 0.6;
  musicBus.gain.value = settings.muted ? 0 : settings.music * 0.32;
}
export const audioTime = (): number | null => (ac?.state === 'running' ? ac.currentTime : null);

export interface Tone { f: number; to?: number; d: number; type?: OscillatorType; v?: number; at?: number; attack?: number; pan?: number }
export interface Noise { f: number; to?: number; d: number; q?: number; v?: number; at?: number; kind?: BiquadFilterType; pan?: number }

function envelope(t0: number, d: number, v: number, attack: number, pan: number, bus: AudioNode): GainNode {
  const g = ac!.createGain(), p = ac!.createStereoPanner();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(attack + 0.01, d));
  p.pan.value = pan;
  g.connect(p).connect(bus);
  return g;
}
export function tone(o: Tone, music = false): void {
  if (!ac || ac.state !== 'running' || settings.muted) return;
  const t0 = music ? (o.at ?? 0) : ac.currentTime + (o.at ?? 0), osc = ac.createOscillator();
  osc.type = o.type ?? 'square';
  osc.frequency.setValueAtTime(o.f, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + o.d);
  osc.connect(envelope(t0, o.d, o.v ?? 0.2, o.attack ?? 0.005, o.pan ?? 0, music ? musicBus : sfxBus));
  osc.start(t0); osc.stop(t0 + o.d + 0.05);
}
export function noise(o: Noise, music = false): void {
  if (!ac || ac.state !== 'running' || settings.muted) return;
  const t0 = music ? (o.at ?? 0) : ac.currentTime + (o.at ?? 0), src = ac.createBufferSource(), fl = ac.createBiquadFilter();
  src.buffer = noiseBuf; src.loop = true;
  fl.type = o.kind ?? 'lowpass'; fl.Q.value = o.q ?? 1;
  fl.frequency.setValueAtTime(o.f, t0);
  if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t0 + o.d);
  src.connect(fl).connect(envelope(t0, o.d, o.v ?? 0.3, 0.004, o.pan ?? 0, music ? musicBus : sfxBus));
  src.start(t0, Math.random() * 0.5); src.stop(t0 + o.d + 0.05);
}
