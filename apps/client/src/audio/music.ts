import { musicOut } from './synth.ts';
import { MOODS, Wind } from './wind.ts';

const AHEAD = 2.6, CROSSFADE = 3.2;
let wanted = 0, playing = -1, wind: Wind | null = null, timer = 0;

/** Troca o clima com o antigo sumindo enquanto o novo chega. Antes do primeiro gesto da pessoa, só guarda o pedido. */
function tick(): void {
  const out = musicOut();
  if (!out) return;
  const { ac, dry, wet, noise } = out, now = ac.currentTime;
  if (wanted !== playing) {
    wind?.stop(now, CROSSFADE);
    wind = new Wind(ac, dry, wet, noise, MOODS[wanted % MOODS.length]!, now, CROSSFADE); playing = wanted;
  }
  wind!.schedule(now + AHEAD);
}
/** 0 é o menu; as arenas dizem o seu em `MapDef.music`. */
export function playMusic(index: number): void {
  wanted = index;
  if (!timer) timer = window.setInterval(tick, 250);
}
