/**
 * Em que folha fica cada cartaz das cinemáticas. Uma folha só, com tudo, passa de 8.000 pontos de altura, e um em cada cinco Androids não aceita isso.
 * Por capítulo, cada um abre só o elenco que usa. Quem aparece em mais de um fica na folha comum; `cenas.test.ts` confere se o capítulo pede todas.
 */
const PAGES: Readonly<Record<string, readonly string[]>> = {
  posters: ['sincelo', 'redoma', 'pararaio'],
  posters_cripta: ['carcereiro', 'carcereiro2', 'saqueador'],
  posters_vulcao: ['aperto_dela', 'aperto_dele', 'aperto_dela_dedos', 'ignara_so'],
  posters_ruinas: ['abraco', 'bloco_gelo', 'cadeira', 'fiscal', 'guardado', 'mulher', 'nivea_rosto', 'palma', 'regua', 'serrador', 'vazio'],
  posters_torre: ['andar', 'barao', 'crianca_a', 'crianca_b', 'lampada', 'mao_menina', 'mao_menina_dedos', 'mao_voltaire', 'mao_voltaire_dedos', 'menina', 'pai', 'pipa', 'vidro_torre'],
  // O elenco do Relógio, com quem visita a Torre e o Parque à parte.
  relogio_torre: ['dalva_0_anda', 'dalva_0_cima', 'dalva_0_reta', 'necro_anda', 'necro_lado', 'volt_anda', 'volt_frente', 'volt_lado', 'volt_linha'],
  relogio_parque: ['crona_anda', 'crona_cha', 'crona_lado', 'crona_mao', 'necro_frente', 'sapatinhos', 'xicarinha'],
};
/** Chefes em close: as peças de um corpo ficam sempre juntas. */
const BODIES: Readonly<Record<string, string>> = { mor: 'posters_mor', barca: 'posters_mor', big: 'posters_bigorna', nau: 'posters_navio', din: 'posters_dinamo', cro: 'posters_cronometro' };
const AT = new Map(Object.entries(PAGES).flatMap(([page, names]) => names.map((n) => [n, page] as const)));

/** Cartazes sem cena marcada vão para `posters_reserva`, que nenhum capítulo carrega. */
export const posterPage = (name: string): string => AT.get(name) ?? BODIES[name.split('_')[0]!] ?? 'posters_reserva';
export const clockPage = (name: string): string => AT.get(name) ?? (/^(crona|necro|volt|dalva|pulso|punho)_/.test(name) ? 'relogio' : 'relogio_gente');
/** O Gramado: os detalhes de perto, as coisas soltas e a gente. */
export const lawnPage = (name: string): string => (/_perto$|^(pinca|palma|mao_tales|pes_sapatos)/.test(name) ? 'gramado_perto' : /^(gn|gi)_/.test(name) ? 'gramado_dupla' : 'gramado');
