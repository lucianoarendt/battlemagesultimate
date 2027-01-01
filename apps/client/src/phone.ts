import { hasTouch } from './input/touch.ts';
import { keepOffline } from './offline.ts';
import { page } from './moldura.ts';
import { settings } from './settings.ts';

/** O que o Chrome entrega quando o jogo pode virar aplicativo. Não está nos tipos do TypeScript. */
interface InstallEvent extends Event { prompt(): Promise<unknown> }
type Lockable = ScreenOrientation & { lock?(to: 'landscape'): Promise<void> };
export interface PhoneHost { /** O jogo foi para o fundo, ou a tela apagou. */ hidden(): void; /** De volta à frente. */ shown(): void; /** O voltar do sistema. Falso quando não há para onde voltar: aí ele sai do jogo. */ back(): boolean; /** Há luta ou cena na tela: nada de baixar arquivos agora. */ busy(): boolean }

const quiet = (p: Promise<unknown> | undefined): void => { p?.catch(() => undefined); };
/** Aberto pelo ícone, como aplicativo: já vem sem as barras do navegador. */
export const asApp = (): boolean => page.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches && !page.document.fullscreenElement;
export const canFill = (): boolean => page.document.fullscreenEnabled === true && !asApp();
const isApple = (): boolean => /iPhone|iPad/.test(navigator.userAgent);
/** No iPhone não há tela cheia pelo navegador: o caminho é a Tela de Início. */
export const appleHint = (): boolean => isApple() && !asApp();

let install: InstallEvent | null = null, left = false, awake: WakeLockSentinel | null = null;
export const canInstall = (): boolean => !!install;
export function installApp(): void { const e = install; install = null; quiet(e?.prompt()); }

/** Tela cheia e deitada. Só funciona dentro de um toque. */
export function fill(): void {
  left = false;
  if (!canFill() || page.document.fullscreenElement) return;
  quiet(page.document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => (page.screen.orientation as Lockable | undefined)?.lock?.('landscape')));
}
export const unfill = (): void => { if (page.document.fullscreenElement) quiet(page.document.exitFullscreen()); };
/** Jogando com controle ninguém encosta na tela, e ela apagaria. */
function stayAwake(): void {
  if ((awake && !awake.released) || document.visibilityState !== 'visible') return;
  quiet(navigator.wakeLock?.request('screen').then((w) => { awake = w; }));
}

/** Quanto os botões de toque aparecem por cima da luta. */
export const showButtons = (): void => { document.documentElement.style.setProperty('--ver', String(settings.touch)); };

/** Cuida do que só existe no celular: tela cheia, tela acesa, ir para o fundo, o voltar do sistema e o jogo sem internet. */
export function settle(host: PhoneHost): void {
  if (!hasTouch()) return;
  document.documentElement.classList.add('celular'); showButtons();
  page.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install = e as InstallEvent; });
  // Quem saiu da tela cheia de propósito só volta a ela pelo botão.
  page.document.addEventListener('fullscreenchange', () => { const on = !!page.document.fullscreenElement; document.documentElement.classList.toggle('cheia', on); if (!on && document.visibilityState === 'visible') left = true; });
  addEventListener('click', (e) => { stayAwake(); if (settings.full && !left && !(e.target instanceof HTMLInputElement)) fill(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { stayAwake(); host.shown(); } else host.hidden(); });
  // Uma entrada a mais no histórico: o voltar do Android chega aqui em vez de fechar o jogo no meio da luta.
  const guard = (): void => { if (page.history.state !== 'jogo') page.history.pushState('jogo', ''); };
  addEventListener('click', guard, true);
  page.addEventListener('popstate', () => { if (host.back()) guard(); else page.history.back(); });
  if (import.meta.env.PROD && 'serviceWorker' in navigator) quiet(keepOffline(() => host.busy()));
}
