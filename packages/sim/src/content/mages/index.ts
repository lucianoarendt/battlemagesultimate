import type { MageDef } from '../types.ts';
import { amora } from './amora.ts';
import { cronos } from './cronos.ts';
import { ignara } from './ignara.ts';
import { necromante } from './necromante.ts';
import { nivea } from './nivea.ts';
import { roberson } from './roberson.ts';
import { voltaire } from './voltaire.ts';

/** Ordem = ordem na tela de seleção. Para adicionar um mago, siga a skill `adicionar-mago`. */
export const MAGES = { necromante, roberson, ignara, nivea, voltaire, cronos, amora } satisfies Record<string, MageDef>;
export type MageId = keyof typeof MAGES;
export const MAGE_IDS = Object.keys(MAGES) as MageId[];
export const isMageId = (v: unknown): v is MageId => typeof v === 'string' && Object.hasOwn(MAGES, v);
