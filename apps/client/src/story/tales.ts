import { DUNGEONS, type DungeonDef, type DungeonId, type LawnStage, MAPS, type RoomState, dungeonMap } from '@bm/sim';
import { mageSheets } from '../render/assets.ts';
import { groundPieces } from '../render/ground-pieces.ts';
import type { Shot } from '../ui/cine.ts';
import type { Voice } from '../ui/voices.ts';
import { CENAS as CRIPTA, DAWN, NIGHT } from './cripta-cenas.ts';
import { ASH, FORGE, CENAS as VULCAO } from './vulcao-cenas.ts';
import { FROST, CENAS as RUINAS, SHORE } from './gelo-cenas.ts';
import { KITCHEN, RELOGIO, TOWER } from './relogio-cenas.ts';
import { RAINFALL, STORM, CENAS as TORRE } from './torre-cenas.ts';
import { GRAMADO, LAWN_FIRST, LAWN_LATER } from './gramado-cenas.ts';
import { lawnSheets, sceneSheets } from './gramado-folhas.ts';
import { FAIR, PARQUE, TOWN } from './parque-fim.ts';
import { DUSK, CENAS as FLORESTA, MILL } from './floresta-cenas.ts';

/** Momentos que podem ter cena. `encontro`: a primeira vez que se vê o mago preso. `forma`: o chefe se monta. `metade`: o chefe chega à metade. `oitavo`: o raio que chega antes do fim, na Torre. `sirene` e `cartao`: a primeira volta do dia e o escritório, no Relógio. `portao`, `fervura` e `abraco`: o balcão, o caldeirão das cartas e o último gesto do Ursão, no Parque. */
export const MOMENTS = [
  'abertura', 'sirene', 'portao', 'encontro', 'resgate', 'cartao', 'fervura', 'assinada',
  // O Gramado: as seis despedidas, a estufa e o trinco vêm antes do chefe; a recusa, o duelo e o fim, depois.
  'roberson', 'ignara', 'nivea_fala', 'nivea', 'voltaire_fala', 'voltaire', 'crona_fala', 'crona', 'amora_fala', 'amora', 'estufa', 'ordem', 'entrada',
  'chefe', 'metade', 'oitavo', 'abraco', 'recusa', 'mascara', 'mais', 'banco', 'nome', 'fim'] as const;
/** O que toca no lugar de `mais` e `banco` quando a segunda pessoa ganha com o Barão. Ficam fora da sessão de cinemáticas do mapa. */
export const INSTEAD = ['mais_dele', 'mais_dele_inteira', 'banco_dele'] as const;
export type Moment = (typeof MOMENTS)[number] | (typeof INSTEAD)[number];
/** Uma fala dita durante o jogo, sem pausar. */
export type Said = readonly [who: Voice, text: string];
/** Tudo o que muda na tela de uma dungeon para outra: cenas, falas, dicas e música. As regras ficam na simulação. */
export interface Tale {
  /** Prefixo com que as cenas vistas são lembradas. Troque quando refizer uma cena, para quem já viu a antiga ver a nova. */ cut: string;
  entering: string;
  /** As folhas de cada parte, num capítulo que não cabe inteiro na memória de um celular. */ parts?: (rooms: readonly RoomState[], stage?: LawnStage) => readonly string[]; /** E as de uma cena sozinha. */ need?: (id: string) => readonly string[];
  /** Folhas de imagem para começar, e as que podem vir baixando durante o jogo. */ first: readonly string[]; later: readonly string[];
  scenes: Partial<Record<Moment, readonly Shot[]>>;
  boss: { name: string; music: number };
  /** Quem oferece as relíquias, como a tela os chama. */ givers: { offer: string; near: string; wait: string };
  /** O que se lê quando as almas se ajoelham, uma frase por oferta. */ souls: readonly string[];
  /** A última súplica de cada alma do cortejo, na ordem de `COURT` em `soul-view.ts`: uma por oferta. */ pleas?: readonly (readonly string[])[];
  letter: { /** Quem assina o papel, em cima do título. */ head?: string; title: string; lines: readonly string[]; sign: string; /** A borda do papel chegou queimada. */ burnt?: boolean };
  /** Outro papel, em salas que têm o seu. */ notes?: Record<string, Tale['letter']>;
  /** Dicas por sala: ao entrar, ou quando ela é vencida. */
  enter: Record<string, string>; clear: Record<string, string>;
  /** Conversas pelo caminho, por sala: ao entrar ou quando ela é vencida. */ talks?: { enter: Record<string, readonly Said[]>; clear: Record<string, readonly Said[]> };
  /** O que o mago salvo diz com o herói quase caindo, e no meio da última parte do chefe. */ cries?: { low: Said; late: Said };
  /** Dicas dos momentos próprios da dungeon: depois do resgate e da metade do chefe, a ponte que cresce, e onde está quem o chefe tirou da luta. */
  rescue: string; half: string; bridge: string; away: string;
  /** Quem cai antes da fogueira levanta aqui. */ bed: string;
  fallen: string; /** O que se lê ao cair nestas salas, em vez de `fallen`. */ falls?: Record<string, string>;
  /** O passo que leva o mago até o posto dele, dito quando fica possível. */ posts?: Record<string, string>;
  /** A placa na porta de cada sala. */ signs?: Record<string, string>;
}
const SOULS = { offer: 'As almas oferecem uma relíquia. Chegue perto para ver; você leva só uma.', near: 'Fique ao lado da alma para aceitar', wait: 'As almas esperam' };
/** A véspera, nas três vitrines do Gramado. */
const EVE = { banco: '“Pedi a ele uma partida de verdade para amanhã, e hoje ninguém se sentou.”', tesoura: '“Deixei a grama bem baixa para amanhã, para ninguém dizer depois que escorregou.”', caderno: '“Já escrevi a data de amanhã, e deixei o resto da página em branco.”' } as const;
export const TALES: Record<DungeonId, Tale> = {
  cripta: {
    cut: 'cripta4:',
    entering: 'Descendo à cripta…', first: NIGHT, later: DAWN, scenes: CRIPTA, boss: { name: 'O Carcereiro', music: 6 },
    givers: SOULS, rescue: '', half: '', bridge: '', away: '',
    souls: ['“Esse passo... nós conhecemos esse passo.”', '“É ele. O rei acordou.”', '“Guardamos isto desde o seu enterro, majestade, porque sempre foi seu.”', '“Leve, meu rei, e abra o portão que não se abre para nós.”'],
    letter: { title: 'Uma carta, com cheiro de morango', lines: ['Achei um jeito de entrar aqui sem acordar ninguém. Só você consegue dormir com tanta corrente em volta.', 'Quando sair, procura a luz verde na floresta. Ele finge que não, mas está com saudade de conversar com alguém vivo. Ou quase.'], sign: 'Sem assinatura. Só um coração.' },
    enter: { altares: 'Fique ao lado de um altar até ele acender. Os dois precisam estar acesos.' },
    clear: { altares: 'Dois caminhos: pelo oeste, o ossário. Pelo sul, a galeria dos espinhos, mais dura e com uma relíquia rara.' },
    bed: 'Levantar no caixão', fallen: 'A morte já tentou isso antes.',
  },
  floresta: {
    cut: 'floresta4:',
    entering: 'Entrando na mata…', first: DUSK, later: MILL, scenes: FLORESTA, boss: { name: 'O Lenhador-Mor', music: 6 },
    givers: SOULS, rescue: 'Agora são dois.', half: 'A couraça segura tudo. Prenda as pernas dele com as raízes do Roberson, e a caldeira se abre.', bridge: 'A mata abriu passagem', away: 'na caldeira',
    souls: ['Elas não sabem ir embora sem que alguém escute.', 'Roberson pergunta: “O que ficou por fazer?”'],
    pleas: [
      [ // a raposa
        '“Três filhotes, na toca debaixo da pedra. Que alguém cace por eles até a neve.”', '“Apague o meu rastro, porque eles ainda seguem o cheiro da mãe.”', '“Roubei a vida inteira, e queria que esta última coisa fosse dada.”',
        '“Não conte aos meus que eu tive medo.”', '“Quebre a armadilha antes que venha uma pata menor.”', '“Quero correr uma vez sem nada atrás de mim.”',
      ],
      [ // o carvalho
        '“Plante uma semente onde eu caí, mesmo que não seja minha.”', '“Quem me cortou brincou à minha sombra. Espero que ele ainda encontre outra.”', '“Havia um ninho no galho do norte. Diga à mãe que eu tentei cair devagar.”',
        '“Não me deixe virar cabo de machado.”', '“Conte os anéis do meu tronco antes do fogo, para que alguém saiba quanto eu vivi.”', '“Deixe o toco, para que quem vier cansado ainda tenha onde se sentar.”',
      ],
      [ // o cervo
        '“Alguém precisa lembrar o caminho da nascente, que só eu sabia.”', '“Eu corri, e a manada ficou. Diga a ela que eu voltei.”', '“Espere o meu filho, que vem logo atrás e tem medo de água.”',
        '“Cante qualquer coisa, para que o último som não seja o da serra.”', '“Feche os meus olhos. A mata ainda queima dentro deles.”', '“Deixe a lanterna acesa até o último de nós sair do escuro.”',
      ],
    ],
    letter: { title: 'Uma carta, com cheiro de framboesa', lines: ['Vim contando os tocos pelo caminho. Parei no trezentos, porque já estava dando nome a eles.', 'O barqueiro está na serraria. Ele carregou a dor de todo mundo por tanto tempo que esqueceu que também pesa. Quando abrir a jaula, não diga nada. Só fique.', 'Um dia eu também vou precisar da barca. Guarda um lugar do seu lado?'], sign: 'Sem assinatura. Dois corações, um deles apagado e refeito.' },
    enter: { trilha: 'A armadura a vapor segura golpes de frente. Ataque a caldeira nas costas, ou logo depois do golpe dele.', margem: 'Conduza o Roberson até a água: a barca atravessa, com os dois a bordo.', comportas: 'Três placas no chão, e vocês são dois. Os mortos do Necromante também têm peso.' },
    clear: { serraria: 'Um broto dorme na beira do barranco. As raízes do Roberson o acordam.', beira: 'Ao sul fica a margem do rio.', fornalha: 'Outro broto dorme na beira do fosso. Raízes nele.' },
    bed: 'Levantar na clareira', fallen: 'O rio viu você chegar e o devolveu à margem.',
  },
  vulcao: {
    cut: 'vulcao4:',
    entering: 'Subindo o vulcão…', first: ASH, later: FORGE, scenes: VULCAO, boss: { name: 'A Bigorna', music: 6 },
    givers: { offer: 'Cada chama forja uma relíquia. Chegue perto para ver; você leva só uma.', near: 'Fique ao lado da chama para aceitar', wait: 'As chamas esperam' },
    rescue: 'A Ignara põe o ferro em brasa. Estoure um tonel perto dele, e ele racha.',
    half: 'Pegue uma chama num forno e leve até a Ignara antes que apague. São três.', bridge: 'A ponte arde: atravesse já!', away: 'sem fogo',
    souls: ['As chamas soltas não fogem, porque procuram uma bigorna.', 'Cada uma forja com o que lembra de casa.'],
    pleas: [
      [ // a vela do quarto das crianças
        '“Eu era a luz do corredor de uma menina que finge não ter medo do escuro.”', '“Ela me deu um nome de gente, e eu queimava mais firme por causa dele.”', '“Eu era a última a dormir na casa, porque alguém precisava ser.”',
        '“Guardo o desejo de aniversário que ela só contou para mim.”', '“Iluminei um parto e um velório na mesma semana, e tremi igual nos dois.”', '“Toda noite ela me apagava com um sopro, mas desta vez quem me apagou foi uma armadura.”', '“Se ela perguntar por mim, diga que eu só fui ali.”',
      ],
      [ // a lareira da sala
        '“Das cinco cadeiras em volta de mim, uma está vazia, e ainda a puxam para perto.”', '“Eu fazia a sopa demorar, que era o meu jeito de todos ficarem.”', '“As brigas daquela casa terminavam olhando para mim.”',
        '“Conheço o riso de cada um pelo jeito que o ar me mexe.”', '“Queimei a carta que ele não teve coragem de mandar, e ainda a sei de cor.”', '“Foram trezentos invernos sem uma noite de folga, e eu nunca pedi uma.”', '“A casa continua de pé, esperando que alguém a acenda.”',
      ],
      [ // a brasa da oficina
        '“Fiz o anel da avó e, com o mesmo ouro, o da neta.”', '“O velho cuspia em mim para ouvir o chiado, e ria toda vez.”', '“Fiz ferradura, panela e chave, mas espada ele nunca deixou.”',
        '“O filho não quis o ofício, mas vinha me ver assim mesmo.”', '“Puseram-me num peito sem ninguém dentro, e nunca senti tanto frio.”', '“Fui eu que fundi o sino da vila, e reconheço aquela voz de longe.”', '“Esta é a última peça que eu faço longe de casa.”',
      ],
    ],
    letter: { title: 'Uma carta, com cheiro de cereja', burnt: true, lines: ['Desculpa a borda queimada, mas ela me abraçou enquanto eu escrevia, e eu não tive coragem de pedir que ela me soltasse.', 'Ela vai te abraçar também, e sem avisar. Deixa ela. Só não esquece de perguntar se ela está com frio, porque ela aquece todo mundo e ninguém nunca pergunta isso a ela.', 'No meio dos moldes tem um de um rosto dormindo, e o bilhete preso nele diz: “Não fazer furos para respirar. O cliente não precisa.” Eu li aquilo três vezes. Você, que já dormiu mil anos, me diz: quem dorme assim ainda sonha?'], sign: 'Sem assinatura. Três corações, um deles chamuscado.' },
    enter: {
      vila: 'Ferro frio quase não sente golpe. Perto de um forno aceso ele fica em brasa e amolece. Estoure um tonel ao lado dele, e ele racha.',
      moldes: 'Três placas no chão, e as prensas não param. Os mortos do Necromante também têm peso.',
      linha: 'As esteiras levam você e levam o ferro. Repare para onde.',
    },
    clear: {
      cais: 'O rio agora é de lava, mas a barca do Roberson continua sendo uma barca. Leve-o até a beira.',
      patamar: 'As raízes do Roberson fazem uma ponte, mas aqui elas queimam em segundos. Não pare no meio.',
      mae: 'Dois caminhos: ao sul, a têmpera. A oeste, o veio vivo, mais duro e com uma relíquia rara.',
      linha: 'Quando o sino tocar, só um pilar ou o metal que ela derramou seguram o som.',
    },
    bed: 'Levantar na vila', fallen: 'Mãos frias ele sempre teve, mas isso nunca provou nada.',
  },
  ruinas: {
    cut: 'gelo4:',
    entering: 'Atravessando a neve…', first: SHORE, later: FROST, scenes: RUINAS, boss: { name: 'O Quebra-Gelo', music: 6 },
    givers: { offer: 'O lago ergue três lembranças. Chegue perto para ver; você leva só uma.', near: 'Fique ao lado do bloco para levar emprestado', wait: 'As lembranças esperam' },
    rescue: 'A Nívea faz chão onde só há água.',
    half: 'O Necromante está no fundo. Resista com a Nívea: água embaixo do navio vira gelo, e gelo prende o casco.', bridge: 'O gelo se fechou', away: 'no fundo do lago',
    souls: ['O gelo guarda o que as pessoas não conseguiram levar para casa.', '“Alguém vem buscar no inverno.”'],
    pleas: [
      [ // um assobio
        '“Deixei aqui o assobio dele, e venho ouvi-lo todo inverno.”', '“Era assim que ele avisava que estava chegando, e eu ainda ponho a água para ferver.”', '“Meu filho aprendeu a música, mas eu nunca contei de quem era.”',
        '“Ele errava a última nota, e eu daria tudo para ouvi-la errada de novo.”', '“O cachorro escuta antes de mim, e corre até a margem.”', '“Três notas são tudo o que eu tenho da voz dele.”', '“No ano passado ele estava mais baixo, e eu achei que era o meu ouvido.”',
      ],
      [ // uma briga
        '“Guardei a nossa última briga, porque isso também era ele.”', '“Eu tinha razão, e venho aqui todo ano ter razão sozinha.”', '“Foi por causa de uma janela aberta, e hoje eu durmo com ela aberta.”',
        '“Ela bateu a porta e voltou para buscar o guarda-chuva. Guardei a volta.”', '“Meu pai nunca pediu desculpa, mas consertou a minha bicicleta sem dizer nada.”', '“Guardei os gritos, mas do que era mesmo que a gente falava?”', '“Da parte bonita todo mundo lembra, então vim guardar a outra.”',
      ],
      [ // um casaco
        '“O casaco ainda tem a forma dos ombros dela, porque eu não o lavei.”', '“No bolso tem uma lista de compras. Comprei tudo. Faltava ela.”', '“Ele serviu na minha filha neste inverno, e ela riu das mangas.”',
        '“A manga ainda dobra onde ela dobrava o braço.”', '“Eu o trouxe para cá para parar de abraçá-lo. Mas é aqui que eu venho abraçá-lo.”', '“Falta um botão que eu sei onde está, e não conto a ninguém.”', '“Ele tinha um cheiro que, até o ano passado, eu sabia dizer qual era.”',
      ],
    ],
    letter: { title: 'Uma carta, com cheiro de groselha', lines: ['Escrevi de luvas, então a letra está horrível, mas a sua sempre foi pior.', 'Ela vai dizer que não esperou por ninguém, mas conta quantas cadeiras tem na sala dela.', 'Procurei no lago alguma coisa sua e achei uma, lá embaixo, onde a luz não chega. Eu não mexi nela, mas ela me pareceu vazia, e isso me deu mais medo do que se estivesse cheia.'], sign: 'Sem assinatura. Quatro corações, um deles desenhado no vidro gelado.' },
    enter: {
      margem: 'O gelo fino racha debaixo de quem para. Continue andando.',
      fino: 'Três placas no chão, e o chão não aguenta muito. Os mortos do Necromante pesam menos.',
      fenda: 'Quando o vento apertar, fique atrás de uma pilastra.',
      estaleiro: 'Três placas, e as esteiras levam tudo para a água. A Nívea faz chão no caminho.',
    },
    clear: {
      margem: 'O fogo da Ignara derrete o gelo sujo que fecha as passagens. Derrete o chão também.',
      cadeiras: 'Dois caminhos: ao sul, o canal. A oeste, a fenda, mais dura e com uma relíquia rara.',
      estaleiro: 'No lago, o gelo da Nívea ergue de novo as pilastras quebradas. Deixe o navio investir contra uma, e ele encalha.',
    },
    bed: 'Levantar na margem', fallen: 'O frio reconheceu você, mas ainda não quis guardá-lo.',
  },
  torre: {
    cut: 'torre5:',
    entering: 'Subindo a torre…', first: RAINFALL, later: STORM, scenes: TORRE, boss: { name: 'O Dínamo', music: 6 },
    givers: { offer: 'Três lâmpadas descem do teto. Chegue perto para ver; você leva só uma.', near: 'Fique embaixo da lâmpada para desenroscar', wait: 'As perguntas esperam' },
    rescue: 'O Voltaire liga o que está desligado.', half: 'No escuro, ele só vê o que brilha. Lance uma magia e saia do lugar.', bridge: 'A ponte desceu', away: 'na torre',
    souls: ['Cada lâmpada queima uma pergunta que alguém não terminou de fazer.', '“Eu ia dizer uma coisa, mas o vidro disse antes.”'],
    pleas: [
      [ // o escuro
        '“Para onde vai o escuro quando acende a luz?”', '“O medo também dorme?”', '“Quando eu fecho os olhos, o quarto continua lá?”', '“Se eu não contar a ninguém, aconteceu?”',
        '“A sombra cansa de me seguir?”', '“Quem apaga a luz para o último?”', '“O vovô sabe que a gente ainda põe o prato dele?”',
      ],
      [ // o mar
        '“O mar descansa quando ninguém está olhando?”', '“A chuva sabe em quem vai cair?”', '“O rio sente falta da nascente?”', '“Onde o vento estava antes de chegar aqui?”',
        '“A árvore sabe que é a mesma da foto?”', '“A lua segue todo mundo ou só a mim?”', '“Se eu cavar até o outro lado, saio de cabeça para baixo?”',
      ],
      [ // o mestre
        '“Quem ensinou o primeiro professor?”', '“Quem é que inventou que eu sou pequeno?”', '“Por que gente grande pergunta e não espera a resposta?”', '“Se todo mundo sabe, por que ninguém fala?”',
        '“Qual era o meu nome antes de eu ter um?”', '“Dá para ter saudade do que não aconteceu?”', '“O que eu ia perguntar mesmo?”',
      ],
    ],
    letter: { title: 'Uma carta, com cheiro de mirtilo', lines: ['Perguntei ao vidro quem você é, e ele respondeu na hora e errou tudo.', 'O moço do chapéu vai dizer que só subiu pelo raio, mas repara no que ele leva enrolado no pulso.', 'Tem uma coisa que eu nunca perguntei a você, porque a resposta ia mudar o jeito de a gente andar lado a lado. Talvez eu pergunte quando a chuva passar.'], sign: 'Sem assinatura. Cinco corações, um deles com um ponto de interrogação dentro.' },
    enter: {
      escola: 'O cobre fica âmbar antes de dar choque. O gelo da Nívea corta a corrente.',
      cisterna: 'Água conduz. Água congelada, não: a Nívea abre caminho.',
      fora: 'Quando o círculo aparecer no chão, saia de baixo do céu.',
      poco: 'A Faísca do Voltaire ricocheteia e procura os relés apagados. Com todos acesos, o elevador sobe.',
      bobinas: 'Placas embaixo dos pés, e um relé para a Faísca. Os três ao mesmo tempo.',
    },
    clear: {
      pararaios: 'Dois caminhos: ao norte, o poço do elevador. A oeste, o lado de fora, mais duro e com uma relíquia rara.',
      bobinas: 'No topo, acenda o relé com o Voltaire e a urna com o Necromante, juntos: o Dínamo engole a sobrecarga e trava.',
    },
    bed: 'Levantar na praça', fallen: 'O vidro disse que você não voltaria.',
  },
  relogio: {
    cut: 'relogio3:',
    entering: 'Atravessando a rua das mesas…', first: KITCHEN, later: TOWER, scenes: RELOGIO, boss: { name: 'O Cronômetro', music: 6 },
    givers: { offer: 'A gaveta se abre, e três relógios saem dela. Chegue perto para ouvir; você leva só um.', near: 'Fique ao lado do relógio para levá-lo', wait: 'Os relógios esperam' },
    rescue: 'A Crona reergue o que caiu e freia o que não para.', half: 'Ela não vê mais o futuro. Desviem por conta própria.', bridge: 'A ponte ficou', away: '',
    souls: ['A Companhia guarda na gaveta o relógio de quem entra, para ninguém conferir a hora de sair.'],
    pleas: [
      [ // o pai
        '“Fiz a barba ontem à noite, e hoje ela já me chega ao peito.”', '“Comprei sapatos para o meu filho ontem, mas hoje ele veio ao portão descalço, porque eles não entraram.”',
        '“Prometi levar o menino para nadar no sábado, e este sábado está demorando.”', '“A mais nova ainda não fala, mas hoje uma voz de criança me chamou de pai pelo portão.”',
      ],
      [ // a noiva
        '“O casamento é no sábado, e o vestido que me serviu ontem hoje não fecha.”', '“Ontem a aliança dançava no meu dedo, e hoje ela não sai nem com sabão.”',
        '“Acordei sabendo de cor os votos que eu só escrevi ontem.”', '“Ele me espera no portão com a mesma flor, e hoje ele estava mais velho que na nossa foto.”',
      ],
      [ // o aprendiz
        '“Comecei na fábrica hoje, e as minhas mãos já sabem o serviço.”', '“Minha voz engrossou no meio do turno, e o contramestre riu.”',
        '“Minha mãe disse que era só por um dia, até o meu pai melhorar.”', '“O velho da bancada ao lado não veio hoje, mas o casaco dele está no gancho.”',
      ],
    ],
    letter: {
      title: 'Uma carta, com cheiro de cranberry', lines: [
        'Já deixei esta carta aqui nove vezes, porque toda vez que a sirene toca ela volta para a minha bolsa. Se você está lendo, é porque andou depressa, e eu estou orgulhosa.',
        'Ela vai responder antes de você terminar de falar. Termina mesmo assim, que ela gosta de saber se acertou. E se ela te servir um chá, repara que ela mesma nunca toma o dela até o fim.',
        'Fiz um bolo para a gente, mas ele também volta, e volta a ser farinha. Já bati a massa nove vezes, e o meu braço está doendo como se fossem nove mesmo. Você ainda demora muito?',
      ], sign: 'Sem assinatura. Seis corações, e o último ficou pela metade, porque a sirene tocou.',
    },
    enter: {
      linha: 'Uma alavanca sozinha não abre a porta. Segure uma até a sirene, e o seu eco vai segurá-la no turno seguinte.',
      dormitorio: 'O apontador carimba quem ele alcança, e o eco de quem foi carimbado trabalha para a Companhia. Derrube o apontador para apagar o carimbo.',
      rua2: 'A rua repete o que você fez nela da primeira vez.',
      pendulo: 'O pêndulo cruza a sala de cinco em cinco segundos. Ele também acerta os autômatos.',
      noite: 'Aqui todo eco é deles. O que você lançar agora volta contra você no próximo turno.',
      escada: 'O Retrocesso da Crona reergue a ponte, mas a sirene a derruba outra vez.',
      engrenagens: 'As duas placas que abrem a porta estão atrás das engrenagens. Primeiro, vença a sala.',
    },
    clear: {
      pendulo: 'Dois caminhos depois da fogueira: ao norte, a escada dos minutos. A leste, o turno da noite, mais duro e com uma relíquia rara.',
      escada: 'Para a última ponte ficar, a Bolha precisa estar na roldana quando a sirene tocar.',
    },
    talks: {
      enter: {
        fogueira: [['crona', 'Eu fiquei olhando você dormir. Em mil anos, você só se virou duas vezes.'], ['necromante', 'Foram três.'], ['crona', 'A terceira eu pulei. Achei que você ia acordar, e não quis estar lá.']],
      },
      clear: {
        escada: [['crona', 'O que ela come?'], ['necromante', 'Você olhou para aquela mesa mil vezes.'], ['crona', 'A mesa eu vi mil vezes, mas o jantar nunca chegou a ser servido.']],
        engrenagens: [['crona', 'No primeiro dia, faltavam dez minutos para ele chegar em casa.'], ['necromante', 'E hoje?'], ['crona', 'Hoje seguram ele por mais de dezoito horas, e pagam por um dia.']],
      },
    },
    cries: { low: ['crona', 'Em todos os futuros você se levanta daí. Ande logo.'], late: ['crona', 'Atrás de você! Eu acho!'] },
    bed: 'Levantar na rua das mesas', fallen: 'A sirene tocou, e a rua põe a mesa de novo.',
  },
  parque: {
    cut: 'parque2:',
    entering: 'Atravessando a rua dos sorrisos…', first: ['ursao', ...TOWN], later: FAIR.filter((n) => n.startsWith('cena_')), scenes: PARQUE, boss: { name: 'O Ursão', music: 6 },
    givers: { offer: 'Três frascos se abrem, e cada um guarda uma voz. Chegue perto para ouvir; você leva só um.', near: 'Fique ao lado do frasco para levá-lo', wait: 'Os frascos esperam' },
    rescue: 'O Beijo da Amora faz o guarda abrir a porta, mas só pega em quem parou de sorrir.', half: 'Ele parou de sorrir. Quando ele se curvar, use o Beijo da Amora no peito dele.', bridge: 'A pontezinha desceu', away: '',
    souls: ['A Companhia engarrafa o que cada um sentia e vende de volta, em doses de uma hora.'],
    pleas: [
      [ // o frasco da manhã
        '“Pus mais açúcar no bolo, porque você tem cara de quem não admite que gosta de doce.”', '“Vi um pato andando atrás de um guarda, e o guarda achou que era importante.”',
        '“O bolo de ontem eu dei para os passarinhos, e o de hoje está melhor.”', '“Aprendi a assobiar para você me achar mais fácil, mas só sai vento.”',
        '“Sonhei que você chegava, e no sonho eu tinha esquecido de varrer a casa.”', '“Um dia eu quero saber o que você acha engraçado. Eu tenho um palpite, e envolve patos.”',
      ],
      [ // o frasco da tarde
        '“A Nívea fica com frio nas mãos e não conta. Leva luvas para ela, mas diz que sobraram.”', '“O moço do chapéu dorme mal quando chove. Pergunta qualquer coisa a ele, que passa.”',
        '“Você dormiu mil anos e aposto que ainda está cansado.”', '“O barqueiro gosta que perguntem como foi o dia. Quase ninguém pergunta.”',
        '“A Ignara me contou que você tem as mãos frias. Eu estou fazendo luvas, e uma já ficou maior que a outra.”', '“A Crona sabe de cor tudo o que vai acontecer, mas adora quando alguém conta uma novidade.”',
      ],
      [ // o frasco da noite
        '“Se a minha letra tremer, é porque a vela está acabando.”', '“Eu não assinei nenhuma, e fico pensando se você reparou.”',
        '“O carteiro disse que você leu e sorriu. Eu perguntei como era, e ele não soube dizer.”', '“Se você não quiser vir, não tem problema, mas eu queria que você me dissesse.”',
        '“Hoje o carteiro nem olhou para a carta. Ele sorriu do mesmo jeito que ontem.”', '“Escrevi uma pergunta e rasguei. Amanhã eu escrevo de novo, e aí eu assino.”',
      ],
    ],
    // Aqui não chega carta: o que se acha pelo chão são as etiquetas do que as pessoas deixaram no balcão.
    letter: { title: 'Etiquetas de presente', lines: ['“Chapéu do Amaro.”', '“Carta da minha irmã. Eu já sabia de cor, mas gostava de reler.”', '“Cobertor do Tuca. Ele ainda não sabe que eu trouxe.”'], sign: 'Alguém cortou todas do mesmo tamanho, para caberem no frasco.' },
    notes: { lojinha: { title: 'A etiqueta de um frasco vazio', lines: ['“Dalva, sapatos.”', '“Rendeu quatro doses. Perguntar ao pai se a menina tem outro par.”'], sign: 'Carimbo da Companhia Caldeira, Divisão dos Afetos.' } },
    enter: {
      avenida: 'Quebre o frasco: quem estiver no perfume ataca quem estiver mais perto, seja quem for.',
      deposito: 'Nem todo presente é presente. Mande um esqueleto na frente.',
      casinha: 'No terceiro clique, vire para o outro lado.',
    },
    clear: {
      casinha: 'Este guarda parou de sorrir. Use o Beijo da Amora nele, e ele abre a porta.',
      tunel: 'O perfume ainda chega ao guarda. Bata na torneira vermelha e, quando ele parar de sorrir, use o Beijo da Amora.',
      feira: 'O perfume ainda chega ao guarda. Bata na torneira vermelha e, quando ele parar de sorrir, use o Beijo da Amora.',
      cartas: 'Com o Necromante, use o Passo Sombrio até a ilha e pise na placa. Depois, use o Beijo da Amora no guarda.',
    },
    talks: {
      enter: {
        fogueira: [['amora', 'Ela contava as horas, e eu contava as cobertas. Você chutou todas.'], ['necromante', 'Em mil anos?'], ['amora', 'Quatrocentas e duas.']],
        tunel: [['amora', 'Você não comeu o bolo.'], ['necromante', 'Tinha tinta.'], ['amora', 'Só de um lado!']],
        feira: [['amora', 'Você não comeu o bolo.'], ['necromante', 'Tinha tinta.'], ['amora', 'Só de um lado!']],
        lojinha: [['amora', 'Qual você achou melhor?'], ['necromante', 'A da borda queimada.'], ['amora', 'Justo a que eu estraguei?'], ['necromante', 'Naquela você não estava sozinha.']],
      },
      clear: {},
    },
    cries: { low: ['amora', 'Fica atrás de mim, que eu cuido disso!'], late: ['amora', 'Não precisa ficar bravo com ele, só não deixa ele pegar você!'] },
    bed: 'Levantar no portão do Parque', fallen: 'Alguém sorriu para você e passou por cima.',
  },
  // O que é dito jogando, e não cabe aqui, está em gramado-falas.ts.
  gramado: {
    cut: 'gramado1:',
    entering: 'Subindo o canal da Companhia…', first: LAWN_FIRST, later: LAWN_LATER, parts: lawnSheets, need: sceneSheets, scenes: GRAMADO, boss: { name: 'O Barão Caldeira', music: 6 },
    givers: { offer: 'Três vitrines se abrem, e de cada uma sai uma voz. Chegue perto para ouvir; você leva só uma.', near: 'Fique ao lado da vitrine para levar', wait: 'As vitrines esperam' },
    rescue: '', half: '', bridge: '', away: '',
    souls: ['A placa diz “Não tocar”, na letra do envelope.'],
    // Uma frase por sala. A galeria e a sala de ensaio são a mesma parada, e por isso a última se repete.
    pleas: [
      [ // o banco
        '“O meu amigo veio correndo me mostrar uma luz que ele aprendeu a fazer com a mão.”', '“Ele disse que sozinho não tinha graça e me ensinou, e eu queimei a barra da calça.”',
        '“Quem perde senta primeiro, e por isso o meu lado do banco já está gasto.”', '“Hoje eu ganhei, e sentei no lado dele para saber como era.”',
        '“Hoje ele perdeu e não reclamou, logo ele, que reclama até do vento.”', EVE.banco, EVE.banco,
      ],
      [ // a tesoura de poda
        '“O mato era mais alto que nós dois, então cortei um quadrado para ele treinar sem incendiar nada.”', '“Ele errou e abriu um buraco na sebe, mas eu aparei em volta a tarde inteira, e ela ficou até melhor.”',
        '“Quando ele conta como ganhou, eu aparo a sebe, para ele pensar que eu não estou ouvindo.”', '“Achei um botão do casaco dele na grama e fiquei com ele, porque achado não é roubado.”',
        '“Hoje aparei a sebe duas vezes, e na segunda ela já estava reta.”', EVE.tesoura, EVE.tesoura,
      ],
      [ // o caderno do placar
        '“Comprei um caderno para o placar, e quem anota sou eu, porque a letra dele é horrível.”', '“Só vale o orbe, cinco acertos derrubam, quem cair pode pedir mais uma, e brisou, morre.”',
        '“Ele tinha duzentas e seis vitórias, e eu, duas. Mas eu pedi mais uma, e agora ele tem duzentas e sete.”', '“Ganhei a terceira! Escrevi tão grande que não sobrou lugar na página.”',
        '“Ele mirou na sebe de propósito, então risquei a vitória de hoje, e já não sei se as outras duas valeram.”', EVE.caderno, EVE.caderno,
      ],
    ],
    // Aqui não chega carta: o que se lê é o que a Companhia deixou na parede.
    letter: {
      head: 'Companhia Caldeira', title: 'Ordem de serviço nº 1',
      lines: ['Serviço: pôr um guarda na porta da cripta, no alto da colina.', 'Instruções: ninguém entra, e o morador não sai.', 'Motivo: se ele acordar e sair sozinho, a gente pode se desencontrar.', 'Prazo: até eu ficar pronto.'],
      sign: 'Prazo vencido há seiscentos anos. Ninguém soube informar quem é o morador. Colina liberada para extração.',
    },
    notes: { respostas: { head: 'Companhia Caldeira', title: 'Divisão das Respostas', lines: ['Máquinas de poda em treino.', 'No gramado, elas não entram.'], sign: '' } },
    signs: {
      calor: 'Feche a porta. O calor é do cliente.', lembrancas: 'Itens não reclamados em um ano passam a ser nossos.', respostas: 'Dúvidas? Não.',
      horas: 'Entrada às seis. Saída a combinar.', afetos: 'Sorria. Você está no estoque.', estufa: 'Limpe os pés.',
    },
    enter: {
      cais: 'O vigia corre para a roda vazia e liga o vapor. Chegue antes dele, ou derrube-o.',
      lembrancas: 'Qualquer ataque ou invocação sua acorda o manequim. Ele atira onde você estava, então saia do lugar.',
      respostas: 'A sebe segura os tiros e o vapor, até o jardineiro cortá-la.',
      horas: 'As duas rodas ligam o mesmo cano. Tire um vigia da roda, e o cano para.',
    },
    posts: {
      cais: 'O portão só fica aberto com alguém na roda, então troque para o Roberson e reme até a boia.',
      calor: 'O gelo fecha o caminho da roda. Troque para a Ignara, derreta-o com a Bola de Fogo e pise na roda.',
      lembrancas: 'Com a Nívea, atire a Lasca na água, que congela e vira chão até a roda.',
      respostas: 'Com o Voltaire, acerte a Faísca no sino para baixar a ponte, e pise na roda do outro lado.',
      horas: 'Com a Crona, fique ao lado da ponte caída e use o Retrocesso. Depois, pise na roda.',
      afetos: 'Use o Beijo da Amora no guarda da cabine, para ele soltar a tampa e ela poder pisar na roda.',
    },
    clear: { afetos: 'À esquerda fica a galeria, e à direita, a sala de ensaio, que é mais dura e tem uma relíquia rara.' },
    talks: {
      enter: {
        calor: [['voltaire', 'Cada porta pede um de nós, e de cada roda sai um cano, então isto é uma armadilha.'], ['necromante', 'Eu sei. Mas quem escreveu a carta me conhece, e eu quero saber de onde.'], ['ignara', 'Uma roda para cada um? Que educado!']],
        respostas: [['amora', 'Ainda dá para ouvir a Ignara.'], ['crona', 'Ela canta a mesma estrofe há quatro minutos.'], ['voltaire', 'Ela só sabe essa, mas não serei eu a reclamar.']],
        horas: [['amora', 'Crona, você sabe como isto acaba?'], ['crona', 'Não, porque eu não vejo mais o futuro.'], ['amora', 'Nem um pedacinho?'], ['crona', 'Ontem eu apostei comigo que ia chover, mas perdi, e gostei muito de perder.']],
        fogueira: [['amora', 'Quer bolo?'], ['necromante', 'Tem tinta?'], ['amora', 'Deste lado, não!'], ['crona', 'Eu aceito o outro lado, se a tinta for de um bom ano.']],
        afetos: [['necromante', 'Estes frascos são os mesmos do balcão do parque.'], ['amora', 'São, mas agora estão vazios. Olha, alguém pôs uma florzinha neste!']],
      },
      clear: {},
    },
    bed: 'Levantar no cais', fallen: 'Alguém ficou segurando a porta até você levantar.',
    falls: { galeria: 'Aqui não tinha ninguém para ver você cair.', ensaio: 'Aqui não tinha ninguém para ver você cair.', gramado: 'A grama é baixa, e a queda foi macia.' },
  },
};

/** Os magos que entram em campo ou em cena no capítulo. */
const castOf = (id: DungeonId): string[] => { const { hero, ally, escort, rooms }: DungeonDef = DUNGEONS[id]; return [...mageSheets([...new Set([hero, ...rooms.flatMap((r) => r.mate ?? [])]), ...(ally ? [ally] : []), ...(escort ? [escort] : [])]), ...(ally === 'nivea' ? ['mage_nivea_brava'] : [])]; };
const groundSheets = (id: DungeonId): string[] => { const map = dungeonMap(id); return [...(groundPieces(map)?.map((p) => p.name) ?? [`ground_${map}`]), ...(MAPS[map].mechanics.some((m) => m.type === 'tide') ? [`tide_${map}`] : []), ...(id === 'ruinas' || id === 'torre' ? [`ice_${map}`] : [])]; };
/** O que precisa estar pronto antes de o capítulo começar. */
export const openingSheets = (id: DungeonId): string[] => [...new Set([...castOf(id), ...groundSheets(id), 'foes', 'relics', ...TALES[id].first])];
/** As cenas e os magos que esta parte do capítulo não usa. O chão, os inimigos e as supremas ficam sempre. */
export const idleSheets = (id: DungeonId, need: readonly string[]): string[] => [...new Set([...castOf(id).filter((n) => n.startsWith('mage_')), ...TALES[id].first, ...TALES[id].later])].filter((n) => !need.includes(n));
/** Tudo o que o capítulo usa. O resto pode sair da memória. */
export const sheetsFor = (id: DungeonId): string[] => [...new Set([...openingSheets(id), ...TALES[id].later])];
