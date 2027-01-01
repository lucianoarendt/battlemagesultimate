export interface Settings { name: string; sound: number; music: number; muted: boolean; shake: boolean; /** Só no controle. */ assist: boolean; rumble: boolean; /** Tela cheia no celular. */ full: boolean; /** Quanto os botões de toque aparecem. */ touch: number; /** A linha com os quadros por segundo. */ meter: boolean }
export const SETTINGS_KEY = 'bm:ajustes';
const DEFAULTS: Settings = { name: '', sound: 0.7, music: 0.5, muted: false, shake: !matchMedia('(prefers-reduced-motion: reduce)').matches, assist: true, rumble: true, full: true, touch: 0.4, meter: false };

function load(): Settings {
  try { return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<Settings>) }; } catch { return { ...DEFAULTS }; }
}
export const settings: Settings = load();
export function saveSettings(patch: Partial<Settings>): void {
  Object.assign(settings, patch);
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* navegação privada: vale só nesta visita */ }
}
/** Volta ao que era antes de a pessoa mexer, sem gravar. */
export const forgetSettings = (): void => { Object.assign(settings, DEFAULTS); };
const still = matchMedia('(prefers-reduced-motion: reduce)');
/** A pessoa pediu ao sistema menos movimento. */
export const calm = (): boolean => still.matches;
