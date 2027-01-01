import { type Meter, reportOf } from '../meter.ts';
import { settings } from '../settings.ts';
import { h } from './dom.ts';

/** O que identifica o aparelho na hora de comparar medidas. Só sai daqui se a pessoa copiar. */
async function deviceLines(hz: number): Promise<string[]> {
  const nav = navigator as Navigator & { deviceMemory?: number; userAgentData?: { getHighEntropyValues(k: string[]): Promise<{ model?: string; platform?: string; platformVersion?: string }> } };
  const ua = await nav.userAgentData?.getHighEntropyValues(['model', 'platformVersion']).catch(() => undefined);
  const gl = document.createElement('canvas').getContext('webgl'), info = gl?.getExtension('WEBGL_debug_renderer_info'), gpu = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'não informada', side = gl ? String(gl.getParameter(gl.MAX_TEXTURE_SIZE)) : '?';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return [
    `Aparelho: ${ua ? [ua.model, ua.platform, ua.platformVersion].filter(Boolean).join(' ') : navigator.userAgent}`,
    `Tela: ${innerWidth}x${innerHeight}, densidade ${devicePixelRatio}, uns ${Math.round(hz)} Hz`,
    `Placa de vídeo: ${gpu}, imagens até ${side}`, `Núcleos: ${navigator.hardwareConcurrency}${nav.deviceMemory ? `, memória ${nav.deviceMemory} GB ou mais` : ''}`,
  ];
}

/** A linha pequena no pé da tela. Fica fora de `#ui`, que é trocado a cada tela. */
export class MeterView {
  readonly el = h('div', { class: 'medidor', 'aria-hidden': 'true', hidden: true });
  private readonly meter: Meter;
  constructor(meter: Meter) { this.meter = meter; }
  tick(): void {
    if (this.el.hidden === settings.meter) this.el.hidden = !settings.meter;
    const now = settings.meter ? this.meter.lately() : null;
    if (now) this.el.textContent = `${Math.round(now.fps)} quadros/s · ${now.work.toFixed(1).replace('.', ',')} ms`;
  }
}

/** Em Ajustes: mostra as medidas e as copia. */
export function meterPanel(meter: Meter, hz: () => number): HTMLElement {
  const text = h('pre', { class: 'medidas', hidden: true, 'data-testid': 'measures' });
  const see = h('button', { class: 'link', 'data-testid': 'measure', onclick: () => {
    void deviceLines(hz()).then(async (lines) => {
      text.textContent = reportOf(meter.rows(), lines); text.hidden = false; text.scrollIntoView({ block: 'nearest' });
      see.textContent = await navigator.clipboard.writeText(text.textContent).then(() => 'Medidas copiadas', () => 'Ver medidas de novo');
    });
  } }, 'Ver e copiar medidas');
  const el = h('div', { class: 'medir' }, see, text); el.hidden = !settings.meter; return el;
}
