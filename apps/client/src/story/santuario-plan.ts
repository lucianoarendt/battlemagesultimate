import type { MageId } from '@bm/sim';

/** A planta do Santuário, em pontos do desenho. É lida pelo jogo e por `tools/art/library.ts`, que pinta a sala por ela. */
export const HALL = { w: 1300, h: 400, /** Onde a parede encontra o chão. */ wall: 214, /** Até onde se anda. */ top: 232, bottom: 372, left: 46, right: 1254 } as const;
/** A porta por onde se entra, à esquerda. */
export const DOOR_X = 74;
/** A mesa dos primeiros livros, embaixo da rosácea. */
export const DESK_X = 220;
export const CASE = { w: 116, h: 176 } as const;
export interface Case { shelf: number; x: number; mage: MageId }
/** Uma estante por mago, na ordem dos capítulos. */
export const CASES: readonly Case[] = (['necromante', 'roberson', 'ignara', 'nivea', 'voltaire', 'cronos', 'amora'] as const).map((mage, i) => ({ shelf: i + 1, x: 368 + i * 138, mage }));
/** Tochas entre as estantes. */
export const TORCHES: readonly number[] = [141, 299, ...CASES.slice(0, -1).map((c) => c.x + 69), 1265];
export const BOOK = { w: 26, h: 32 } as const;
/** Ordem dos livros na folha `livros`. */
export const BOOK_IDS = ['vida', 'poder', 'mana', 'sombra', 'cova', 'sono', 'dizimo', 'remada', 'travessia', 'suplica', 'faisca', 'calor', 'fornalha', 'geada', 'neve', 'passo', 'pergunta', 'fio', 'antena', 'minuto', 'dormir', 'reserva', 'vizinhanca', 'cafune', 'postal'] as const;
