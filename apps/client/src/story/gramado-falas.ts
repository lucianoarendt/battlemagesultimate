import { MAGES, type MageId } from '@bm/sim';
import type { Said } from './tales.ts';

/** O que se diz e se lê jogando o Gramado, fora das cenas. Só dados e funções puras: quem sabe a hora de cada um é `story-mode.ts`. */

// ---- o nome de quem joga
/** Três falas chamam o Necromante pelo nome escrito em “Seu nome”. Sem nome, cada uma tem a sua versão, e nada indica que faltou algo. */
const CALLS = {
  chefe: ['— {nome}. É seu. Você esqueceu até isso?', '— É o seu. Você esqueceu até isso?'],
  nome: ['— Oi, {nome}.', '— Oi.'],
  fim: ['— {nome}! A tesoura ficou no banco!', '— Ei! A tesoura ficou no banco!'],
} as const;
export type Call = keyof typeof CALLS;
/** O nome como as falas o usam: sem sobra de espaço, com até 14 letras, ou vazio. Em dupla, passe o de quem joga com o Necromante. */
export const calledBy = (raw: string | null | undefined): string => [...(raw ?? '').trim().replace(/\s+/g, ' ')].slice(0, 14).join('').trim();
export const call = (id: Call, raw: string | null | undefined): string => { const name = calledBy(raw), [with_, without] = CALLS[id]; return name ? with_.replace('{nome}', () => name) : without; };

// ---- os cinco encaixes, na ordem do contrato: chama, lágrima, interrogação, ampulheta, lacre
export const SOCKETS = ['ignara', 'nivea', 'voltaire', 'cronos', 'amora'] as const satisfies readonly MageId[];
/** O Barão chegou antes (`socket`). */
export const TAKES: readonly Said[] = [
  ['barao', 'Antes, as suas mãos eram quentes.'],
  ['barao', 'Esta é por minha causa, então é minha.'],
  ['barao', 'Você queria saber até o nome das formigas.'],
  ['barao', 'Você dormiu mil anos, e eu passei todos eles acordado.'],
  ['barao', 'Você gostava de mim. Está tudo aqui, medido.'],
];
/** O Necromante chegou antes, e o mago empresta (`lend`). */
export const LENDS: readonly Said[] = [
  ['ignara', 'Essa é minha, mas eu empresto! Pega, pega, está quentinha!'],
  ['nivea', 'Leve. Está frio, mas segura.'],
  ['voltaire', 'Vai um raio. Eu sugiro que você saia de baixo.'],
  ['crona', 'Dou a você dois minutos. Eu acho que são dois.'],
  ['amora', 'É emprestado, viu? Você tem que voltar para me devolver!'],
];

// ---- a roda da recusa (`part`): o que volta a ele, contado pelo narrador, e o mago que se apaga
export const PARTS: readonly { feel: string; fades: Said }[] = [
  { feel: 'Os dedos dele esquentaram, e ele reparou que a grama estava fria.', fades: ['ignara', 'Olha só... que frio engraçado.'] },
  { feel: 'Alguém riu perto da sebe, e ele quase soube de quem era a risada.', fades: ['nivea', 'Duzentos e oito, o assobio. Duzentos e nove...'] },
  { feel: 'Ele quis saber o nome daquela grama, e por que ela não crescia.', fades: ['voltaire', 'Eu ia perguntar uma coisa.'] },
  { feel: 'A tarde ficou comprida, como eram as tardes naquele lugar.', fades: ['crona', 'Com licença, que horas são?'] },
  { feel: 'Ele soube a resposta que devia à Amora, e a resposta era sim.', fades: ['amora', 'De quem são estas cartas?'] },
];

// ---- o duelo
const COUNT = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco'] as const;
/** O herói acertou: `hits` é o placar dele, `taken` o do Barão. No terceiro a máscara racha, e no quinto ele cai: aí quem fala é a cena. */
export const onHit = (hits: number, taken: number): Said | null => hits === 1 ? ['barao', `Um a ${COUNT[taken] ?? taken}.`] : hits === 2 ? ['barao', 'Dois. Você ainda começa pela esquerda.'] : hits === 4 ? ['barao', 'Falta um. Não mira na sebe.'] : null;
/** O Barão acertou pela `taken`ª vez. */
export const onTaken = (taken: number): Said | null => { const text = ['Eu avisei. Brisou, morre.', 'Essa eu treinei.', 'Você abaixou o ombro. Você sempre abaixa o ombro.'][taken - 1]; return text ? ['barao', text] : null; };
/** Do placar de antes ao de agora, como vêm no acontecimento `score`: acertos do herói * 10 + acertos do Barão. */
export function onScore(was: number, now: number): Said | null {
  const mine = Math.floor(now / 10), his = now % 10;
  return mine > Math.floor(was / 10) ? onHit(mine, his) : his > was % 10 ? onTaken(his) : null;
}
/** Quase caindo: com os magos nos postos, quem chama é a Amora; no duelo, o Barão. */
export const LOW: { posts: Said; duel: Said } = { posts: ['amora', 'A porta ainda está aberta! Eu não saí daqui!'], duel: ['barao', 'Se você cair assim, não vale.'] };
/** O herói caiu pela `nth`ª vez nesta parte da luta. */
export const onFall = (duel: boolean, nth: number): Said => ['barao', !duel ? 'Levanta. Eu esperei demais para ser só isso.' : nth < 3 ? 'Você deixou. De novo.' : 'Eu também perdi duzentas e oito. Mais uma.'];

// ---- a caminhada até o cais, ao passar pelas mudas da estufa. Depois dela, só os passos
export const WALK: readonly Said[] = [
  ['tales', 'Você anda devagar.'], ['necromante', 'Você também.'], ['tales', 'Eu estou morto. Qual é a sua desculpa?'], ['necromante', 'Dormi de mau jeito.'],
  ['tales', 'Então você brisou por mil anos.'], ['necromante', 'E você morreu.'], ['tales', 'Todo mundo brisou, todo mundo morreu.'],
];

/** Gente contratada, no meio da luta. Cada linha é uma conversa inteira. */
export const STAFF: { watch: readonly (readonly Said[])[]; collector: readonly Said[] } = {
  watch: [[['vigia', 'O contrato diz para ficar na roda, e eu fico na roda.']], [['vigia', 'Quem é que rende a gente?'], ['vigia', 'Ninguém. Não está no contrato.']]],
  collector: [['cobrador', 'A sua última magia está retida por falta de pagamento.']],
};

// ---- textos de tela
export const TIPS = {
  /** O primeiro `locked`, e não a entrada da sala 2: antes disso nada está trancado. */ locked: 'O cobrador trancou a sua última magia. Derrube-o para tê-la de volta.',
  socket: 'Chegue ao encaixe antes do Barão e fique nele. Enquanto você ficar, o mago empresta a magia.',
  parts: 'Chegue perto de cada parte. Quando quiser, saia da roda.',
  duel: 'Só o orbe. Cinco acertos. As relíquias e os livros não valem aqui.',
  stay: 'Vá até ele e fique ao lado dele.',
  walk: 'Leve o Tales até o cais, sem sair de perto dele.',
} as const;
/** Um mago subiu na roda dele (`post`). */
export const stayed = (mage: MageId): string => `${MAGES[mage].name} ficou no posto. A porta continua aberta.`;
/** O botão de quem cai no duelo, e o último do jogo. */
export const ONCE_MORE = 'Mais uma';
/** Antes do duelo, com uma segunda pessoa: dez segundos para responder. Sem resposta, quem joga é a IA. */
export const ASK = {
  secs: 10, says: 'A outra pessoa pode jogar com o Barão.', yes: 'Jogar com o Barão', no: 'Só assistir', wait: 'A outra pessoa está escolhendo…',
  left: (secs: number): string => `O Barão joga sozinho em ${secs} s`,
} as const;
