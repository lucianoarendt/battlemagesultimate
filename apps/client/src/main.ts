import './ui/style.css';
import { App } from './app.ts';
import { unlockAudio } from './audio/synth.ts';
import { loadAssets } from './render/assets.ts';
import { h } from './ui/dom.ts';

const ui = document.querySelector<HTMLDivElement>('#ui')!, canvas = document.querySelector<HTMLCanvasElement>('#arena')!;

async function boot(): Promise<void> {
  const bar = h('i'), load = h('section', { class: 'screen center' }, h('div', { class: 'panel' }, h('p', {}, 'Acendendo os cajados…'), h('div', { class: 'bar mana', style: 'width:240px;height:14px' }, bar)));
  bar.className = 'fill'; ui.append(load);
  const assets = await loadAssets((p) => { bar.style.width = `${p * 100}%`; });
  const app = new App(canvas, ui, assets);
  for (const ev of ['pointerdown', 'keydown'] as const) addEventListener(ev, unlockAudio);
  if (new URLSearchParams(location.search).has('debug') || sessionStorage.getItem('bm:debug')) { sessionStorage.setItem('bm:debug', '1'); Object.assign(window, { bm: app }); }
  app.start(); // limpa o endereço: leia os parâmetros antes
  let last = performance.now();
  const loop = (now: number): void => {
    const dt = Math.min(0.1, Math.max(0, now - last) / 1000); last = now;
    app.pollOnline(); app.frame(performance.now(), dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
boot().catch((e: unknown) => { console.error(e); ui.replaceChildren(h('section', { class: 'screen center' }, h('div', { class: 'panel' }, h('p', { role: 'alert' }, 'O jogo não carregou. Recarregue a página.')))); });
