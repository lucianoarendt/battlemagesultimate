import { hasTouch } from './input/touch.ts';
import { settings } from './settings.ts';

/** O que o Chrome entrega quando o jogo pode virar aplicativo. Não está nos tipos do TypeScript. */
interface InstallEvent extends Event { prompt(): Promise<unknown> }
type Lockable = ScreenOrientation & { lock?(to: 'landscape'): Promise<void> };
export interface PhoneHost { /** O jogo foi para o fundo, ou a tela apagou. */ hidden(): void; /** De volta à frente. */ shown(): void; /** O voltar do sistema. Falso quando não há para onde voltar: aí ele sai do jogo. */ back(): boolean }

const quiet = (p: Promise<unknown> | undefined): void => { p?.catch(() => undefined); };
/** Aberto pelo ícone, como aplicativo: já vem sem as barras do navegador. */
export const asApp = (): boolean => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches && !document.fullscreenElement;
export const canFill = (): boolean => document.fullscreenEnabled === true && !asApp();
const isApple = (): boolean => /iPhone|iPad/.test(navigator.userAgent);
/** No iPhone não há tela cheia pelo navegador: o caminho é a Tela de Início. */
export const appleHint = (): boolean => isApple() && !asApp();

let install: InstallEvent | null = null, left = false, awake: WakeLockSentinel | null = null;
export const canInstall = (): boolean => !!install;
export function installApp(): void { const e = install; install = null; quiet(e?.prompt()); }

/** Tela cheia e deitada. Só funciona dentro de um toque. */
export function fill(): void {
  left = false;
  if (!canFill() || document.fullscreenElement) return;
  quiet(document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => (screen.orientation as Lockable | undefined)?.lock?.('landscape')));
}
export const unfill = (): void => { if (document.fullscreenElement) quiet(document.exitFullscreen()); };
/** Jogando com controle ninguém encosta na tela, e ela apagaria. */
function stayAwake(): void {
  if ((awake && !awake.released) || document.visibilityState !== 'visible') return;
  quiet(navigator.wakeLock?.request('screen').then((w) => { awake = w; }));
}

/** Cuida do que só existe no celular: tela cheia, tela acesa, ir para o fundo, o voltar do sistema e o jogo sem internet. */
export function settle(host: PhoneHost): void {
  if (!hasTouch()) return;
  document.documentElement.classList.add('celular');
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install = e as InstallEvent; });
  // Quem saiu da tela cheia de propósito só volta a ela pelo botão.
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.visibilityState === 'visible') left = true; });
  addEventListener('click', (e) => { stayAwake(); if (settings.full && !left && !(e.target instanceof HTMLInputElement)) fill(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { stayAwake(); host.shown(); } else host.hidden(); });
  // Uma entrada a mais no histórico: o voltar do Android chega aqui em vez de fechar o jogo no meio da luta.
  const guard = (): void => { if (history.state !== 'jogo') history.pushState('jogo', ''); };
  addEventListener('click', guard, true);
  addEventListener('popstate', () => { if (host.back()) guard(); else history.back(); });
  if (import.meta.env.PROD && 'serviceWorker' in navigator) quiet(navigator.serviceWorker.register('/sw.js'));
}
