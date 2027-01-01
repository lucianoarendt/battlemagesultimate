/** Cada casa do histograma vale 1 ms; a última junta tudo que demorou mais. */
const SLOTS = 120;
interface Tally { frames: number; ms: number; work: number; gaps: Uint32Array }
export interface Row { place: string; secs: number; fps: number; /** Média do 1% de quadros mais lentos, em quadros por segundo. */ low: number; /** Milissegundos de preparo de cada quadro, sem a parte da placa de vídeo. */ work: number }

/** Conta quadros por lugar do jogo, para saber onde um aparelho engasga. */
export class Meter {
  private readonly places = new Map<string, Tally>();
  private recent = { frames: 0, ms: 0, work: 0 };
  /** Um quadro: quanto veio depois do anterior e quanto o jogo levou para prepará-lo. */
  frame(place: string, gap: number, work: number): void {
    if (gap <= 0 || gap > 1000) return; // a aba ficou escondida
    let t = this.places.get(place); if (!t) { t = { frames: 0, ms: 0, work: 0, gaps: new Uint32Array(SLOTS) }; this.places.set(place, t); }
    t.frames++; t.ms += gap; t.work += work; t.gaps[Math.min(SLOTS - 1, Math.round(gap))]!++;
    const r = this.recent; r.frames++; r.ms += gap; r.work += work;
  }
  /** O último meio segundo, e recomeça. Nulo enquanto ele não se completa. */
  lately(): { fps: number; work: number } | null {
    const { frames, ms, work } = this.recent; if (ms < 500) return null;
    this.recent = { frames: 0, ms: 0, work: 0 }; return { fps: (frames * 1000) / ms, work: work / frames };
  }
  rows(): Row[] {
    return [...this.places].filter(([, t]) => t.ms >= 1000).map(([place, t]) => {
      const worst = Math.max(1, Math.ceil(t.frames / 100)); let left = worst, sum = 0;
      for (let i = SLOTS - 1; i > 0 && left > 0; i--) { const n = Math.min(left, t.gaps[i]!); sum += n * i; left -= n; }
      return { place, secs: t.ms / 1000, fps: (t.frames * 1000) / t.ms, low: (worst * 1000) / Math.max(1, sum), work: t.work / t.frames };
    });
  }
}
const n1 = (v: number): string => v.toFixed(1).replace('.', ',');
/** O texto que a pessoa copia e manda. */
export const reportOf = (rows: readonly Row[], device: readonly string[]): string => ['BattleMages, medidas de desempenho', ...device, '', ...(rows.length ? rows.map((r) => `${r.place}: ${Math.round(r.fps)} quadros/s, piores ${Math.round(r.low)}, preparo ${n1(r.work)} ms (${Math.round(r.secs)} s)`) : ['Ainda sem medidas: jogue um pouco e volte aqui.'])].join('\n');
