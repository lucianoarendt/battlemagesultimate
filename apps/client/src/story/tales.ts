import type { DungeonId } from '@bm/sim';
import type { Shot } from '../ui/cine.ts';
import { CENAS as CRIPTA, DAWN, NIGHT } from './cripta-cenas.ts';
import { DUSK, CENAS as FLORESTA, MILL } from './floresta-cenas.ts';

/** Momentos que podem ter cena. `encontro`: a primeira vez que se vê o mago preso. `forma`: o chefe se monta. `metade`: o chefe chega à metade. */
export const MOMENTS = ['abertura', 'encontro', 'resgate', 'chefe', 'metade', 'fim'] as const;
export type Moment = (typeof MOMENTS)[number];
/** Tudo o que muda na tela de uma dungeon para outra: cenas, falas, dicas e música. As regras ficam na simulação. */
export interface Tale {
  /** Prefixo com que as cenas vistas são lembradas. Troque quando refizer uma cena, para quem já viu a antiga ver a nova. */ cut: string;
  entering: string;
  /** Folhas de imagem para começar, e as que podem vir baixando durante o jogo. */ first: readonly string[]; later: readonly string[];
  scenes: Partial<Record<Moment, readonly Shot[]>>;
  boss: { name: string; music: number };
  /** O que se lê quando as almas se ajoelham, uma frase por oferta. */ souls: readonly string[];
  /** A última súplica de cada alma do cortejo, na ordem de `COURT` em `soul-view.ts`: uma por oferta. */ pleas?: readonly (readonly string[])[];
  letter: { title: string; lines: readonly string[]; sign: string };
  /** Dicas por sala: ao entrar, ou quando ela é vencida. */
  enter: Record<string, string>; clear: Record<string, string>;
  /** Quem cai antes da fogueira levanta aqui. */ bed: string;
  fallen: string;
}
export const TALES: Record<DungeonId, Tale> = {
  cripta: {
    cut: '',
    entering: 'Descendo à cripta…', first: NIGHT, later: DAWN, scenes: CRIPTA, boss: { name: 'O Carcereiro', music: 6 },
    souls: ['“Esse passo... nós conhecemos esse passo.”', '“É ele. O rei acordou.”', '“Majestade. Isto sempre foi seu.”', '“Leve, meu rei. E abra o portão por nós.”'],
    letter: { title: 'Uma carta, com cheiro de morango', lines: ['Achei um jeito de entrar aqui sem acordar ninguém. Só você consegue dormir com tanta corrente em volta.', 'Quando sair, procura a luz verde na floresta. Ele finge que não, mas está com saudade de conversar com alguém vivo. Ou quase.'], sign: 'Sem assinatura. Só um coração.' },
    enter: { altares: 'Fique ao lado de um altar até ele acender. Os dois precisam estar acesos.' },
    clear: { altares: 'Dois caminhos: pelo oeste, o ossário. Pelo sul, a galeria dos espinhos, mais dura e com uma relíquia rara.' },
    bed: 'Levantar no caixão', fallen: 'A morte já tentou isso antes.',
  },
  floresta: {
    cut: 'floresta2:',
    entering: 'Entrando na mata…', first: DUSK, later: MILL, scenes: FLORESTA, boss: { name: 'O Lenhador-Mor', music: 6 },
    souls: ['Elas não sabem ir embora sem que alguém escute.', 'Roberson pergunta: “O que ficou por fazer?”'],
    pleas: [
      [ // a raposa
        '“Três filhotes, na toca debaixo da pedra. Que alguém cace por eles até a neve.”', '“Apague o meu rastro. Eles ainda seguem o cheiro da mãe.”', '“Roubei a vida inteira. Que esta última coisa seja dada.”',
        '“Não conte aos meus que eu tive medo.”', '“Quebre a armadilha. A próxima pata pode ser pequena.”', '“Quero correr uma vez sem nada atrás de mim.”',
      ],
      [ // o carvalho
        '“Plante uma semente onde eu caí. Não precisa ser minha.”', '“Quem me cortou brincou à minha sombra. Que ele ainda encontre outra.”', '“Havia um ninho no galho do norte. Diga à mãe que eu tentei cair devagar.”',
        '“Não me deixe virar cabo de machado.”', '“Trezentos invernos escritos em mim. Que alguém os leia antes do fogo.”', '“Deixe o toco. Quem vier cansado ainda pode se sentar.”',
      ],
      [ // o cervo
        '“Alguém precisa lembrar o caminho da nascente. Só eu sabia.”', '“Eu corri, e a manada ficou. Diga a ela que eu voltei.”', '“Espere o meu filho. Ele vem logo atrás, e tem medo de água.”',
        '“Que o último som não seja o da serra. Cante qualquer coisa.”', '“Feche os meus olhos. A mata ainda queima dentro deles.”', '“Deixe a lanterna acesa. Tem muitos de nós no escuro.”',
      ],
    ],
    letter: { title: 'Uma carta, com cheiro de framboesa', lines: ['Vim contando os tocos pelo caminho. Parei no trezentos, porque já estava dando nome a eles.', 'O barqueiro está na serraria. Ele carregou a dor de todo mundo por tanto tempo que esqueceu que também pesa. Quando abrir a jaula, não diga nada. Só fique.', 'Um dia eu também vou precisar da barca. Guarda um lugar do seu lado?'], sign: 'Sem assinatura. Dois corações, um deles apagado e refeito.' },
    enter: { trilha: 'A armadura a vapor segura golpes de frente. Ataque a caldeira nas costas, ou logo depois do golpe dele.', margem: 'Conduza o Roberson até a água: a barca atravessa, com os dois a bordo.', comportas: 'Três placas no chão, e vocês são dois. Os mortos do Necromante também têm peso.' },
    clear: { serraria: 'Um broto dorme na beira do barranco. As raízes do Roberson o acordam.', beira: 'Ao sul fica a margem do rio.', fornalha: 'Outro broto dorme na beira do fosso. Raízes nele.' },
    bed: 'Levantar na clareira', fallen: 'O rio viu você chegar. E devolveu.',
  },
};
