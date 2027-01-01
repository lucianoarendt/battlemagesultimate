import './ui/style.css';
import { App } from './app.ts';
import { unlockAudio } from './audio/synth.ts';
import { loadAssets } from './render/assets.ts';
import { frame, wantsFrame } from './moldura.ts';
import { settle } from './phone.ts';
import { h } from './ui/dom.ts';
import { followWipe } from './ui/wipe.ts';

const ui = document.querySelector<HTMLDivElement>('#ui')!, canvas = document.querySelector<HTMLCanvasElement>('#arena')!;

async function boot(): Promise<void> {
  const bar = h('i'), load = h('section', { class: 'screen center waiting' }, h('p', {}, 'Acendendo os cajados…'), h('div', { class: 'load' }, bar));
  ui.append(load);
  const assets = await loadAssets((p) => { bar.style.width = `${p * 100}%`; });
  const app = new App(canvas, ui, assets);
  // No toque, o navegador só aceita o gesto quando o dedo sai da tela.
  for (const ev of ['pointerdown', 'keydown', 'pointerup', 'click'] as const) addEventListener(ev, unlockAudio);
  if (new URLSearchParams(location.search).has('debug') || sessionStorage.getItem('bm:debug')) { sessionStorage.setItem('bm:debug', '1'); Object.assign(window, { bm: app }); }
  app.onGesture = unlockAudio; followWipe();
  settle(app.phone);
  app.start(); // limpa o endereço: leia os parâmetros antes
  let last = performance.now();
  const loop = (now: number): void => {
    if (!app.pace.due(now)) { requestAnimationFrame(loop); return; }
    const gap = now - last, dt = Math.min(0.1, Math.max(0, gap) / 1000); last = now;
    app.pollOnline(); const began = performance.now(); app.frame(began, dt); app.measure(gap, performance.now() - began);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
if (wantsFrame()) frame();
else boot().catch((e: unknown) => { console.error(e); ui.replaceChildren(h('section', { class: 'screen center waiting' }, h('p', { role: 'alert' }, 'O jogo não carregou. Recarregue a página.'))); });
