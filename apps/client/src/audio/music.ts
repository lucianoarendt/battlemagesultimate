import { settings } from '../settings.ts';
import { musicOut } from './synth.ts';
import { Song, arrangement } from './song.ts';

const AHEAD = 2.6, OUT = 1.4, IN = 0.5;
let wanted = 0, playing = -1, song: Song | null = null, timer = 0;

/** Troca o clima com o antigo sumindo enquanto o novo chega. Antes do primeiro gesto da pessoa, só guarda o pedido. */
function tick(): void {
  const out = musicOut();
  if (!out) return;
  const { ac, dry, wet, noise } = out, now = ac.currentTime;
  // Sem ninguém para ouvir (mudo, volume zero ou aba escondida), não gasta processador.
  if (document.hidden || settings.muted || !settings.music) { song?.stop(now, 0.2); song = null; playing = -1; return; }
  if (wanted !== playing) {
    song?.stop(now, OUT);
    song = new Song(ac, dry, wet, noise, arrangement(wanted), now, IN); playing = wanted;
  }
  song!.schedule(now + AHEAD);
}
/** 0 é o menu; as arenas dizem o seu em `MapDef.music`. */
export function playMusic(index: number): void {
  wanted = index;
  if (timer) return;
  timer = window.setInterval(tick, 250);
  document.addEventListener('visibilitychange', tick);
}
/** Semitons do arranjo atual, para os efeitos que citam o tema saírem no mesmo tom. */
export const themeShift = (): number => arrangement(wanted).shift;
