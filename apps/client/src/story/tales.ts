import type { DungeonId } from '@bm/sim';
import type { Shot } from '../ui/cine.ts';
import { CENAS as CRIPTA, DAWN, NIGHT } from './cripta-cenas.ts';
import { DUSK, CENAS as FLORESTA, MILL } from './floresta-cenas.ts';

/** Momentos que podem ter cena. `encontro`: a primeira vez que se vê o mago preso. `forma`: o chefe se monta. `metade`: o chefe chega à metade. */
export type Moment = 'abertura' | 'encontro' | 'resgate' | 'chefe' | 'metade' | 'fim';
/** Tudo o que muda na tela de uma dungeon para outra: cenas, falas, dicas e música. As regras ficam na simulação. */
export interface Tale {
  entering: string;
  /** Folhas de imagem para começar, e as que podem vir baixando durante o jogo. */ first: readonly string[]; later: readonly string[];
  scenes: Partial<Record<Moment, readonly Shot[]>>;
  boss: { name: string; music: number };
  souls: readonly string[];
  letter: { title: string; lines: readonly string[]; sign: string };
  /** Dicas por sala: ao entrar, ou quando ela é vencida. */
  enter: Record<string, string>; clear: Record<string, string>;
  /** Quem cai antes da fogueira levanta aqui. */ bed: string;
  fallen: string;
}
export const TALES: Record<DungeonId, Tale> = {
  cripta: {
    entering: 'Descendo à cripta…', first: NIGHT, later: DAWN, scenes: CRIPTA, boss: { name: 'O Carcereiro', music: 6 },
    souls: ['“Esse passo... nós conhecemos esse passo.”', '“É ele. O rei acordou.”', '“Majestade. Isto sempre foi seu.”', '“Leve, meu rei. E abra o portão por nós.”'],
    letter: { title: 'Uma carta, com cheiro de morango', lines: ['Achei um jeito de entrar aqui sem acordar ninguém. Só você consegue dormir com tanta corrente em volta.', 'Quando sair, procura a luz verde na floresta. Ele finge que não, mas está com saudade de conversar com alguém vivo. Ou quase.'], sign: 'Sem assinatura. Só um coração.' },
    enter: { altares: 'Fique ao lado de um altar até ele acender. Os dois precisam estar acesos.' },
    clear: { altares: 'Dois caminhos: pelo oeste, o ossário. Pelo sul, a galeria dos espinhos, mais dura e com uma relíquia rara.' },
    bed: 'Levantar no caixão', fallen: 'A morte já tentou isso antes.',
  },
  floresta: {
    entering: 'Entrando na mata…', first: DUSK, later: MILL, scenes: FLORESTA, boss: { name: 'O Lenhador-Mor', music: 6 },
    souls: ['“O barqueiro não vem. Você o conhece?”', '“Fui raposa por seis verões. Leve o que juntei.”', '“Fui carvalho. Minha última súplica é que a mata continue.”', '“Ele nos ouviu a vida inteira. Agora ouça por ele.”', '“Quando isso acabar, nos leve para o outro lado.”'],
    letter: { title: 'Uma carta, com cheiro de framboesa', lines: ['Você demorou! Tudo bem, mil anos também é demorar.', 'O barqueiro está na serraria. Prenderam ele porque ele não parava de pedir licença para as árvores. Quando soltar, não agradece muito: ele fica sem jeito.', 'Guardei um lugar na barca. Não para mim. Para quando você cansar.'], sign: 'Sem assinatura. Dois corações, um deles torto.' },
    enter: { trilha: 'Cavaleiros seguram golpes de frente. Ataque pelas costas, ou logo depois que eles golpeiam.', margem: 'Conduza o Roberson até a água: a barca atravessa, com os dois a bordo.', comportas: 'Três placas no chão, e vocês são dois. Os esqueletos do Necromante também pesam.' },
    clear: { serraria: 'O broto ao lado do barranco dorme. As raízes do Roberson acordam ele.', beira: 'Para o sul, a margem do rio.', fornalha: 'Outro broto, na beira do fosso. Raízes nele.' },
    bed: 'Levantar na clareira', fallen: 'Ainda não é a sua vez de subir na barca.',
  },
};
