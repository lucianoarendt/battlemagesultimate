# Arquitetura

## Quem depende de quem

```
packages/sim  <-  packages/protocol  <-  apps/server
      ^                  ^
      +------------------+------------  apps/client
```

`sim` não importa ninguém. Servidor e cliente rodam exatamente o mesmo `step(estado, entradas)`.

## Um tick online

1. O cliente lê teclado, mouse, toque ou controle e monta `{ b, a, d }`: botões, ângulo e distância da mira. Só envia quando muda, ou a cada 400 ms, marcando o tick a que a entrada se destina.
2. Na mesma hora ele aplica essa entrada na sua cópia do estado (predição). O próprio mago responde sem esperar a rede.
3. O Durable Object da sala guarda a entrada na fila do jogador e a usa no tick certo. Se nada chegou, repete a última.
4. A cada 2 ticks o servidor manda o estado e os eventos. `viewFor` tira dali a posição de um rival escondido.
5. O cliente troca sua cópia pela do servidor e reaplica as entradas que ele ainda não viu. A diferença some em alguns quadros.
6. O rival aparece 3 ticks no passado, interpolado entre dois estados recebidos.

A margem com que as entradas chegam antes do tick se ajusta sozinha: o servidor devolve em `lead` com quanta folga chegou a última.

O cliente repete a entrada atual a cada 0,4 s, então uma mensagem perdida se corrige sozinha. Se ele passa 1,5 s calado (aba escondida, página travada), o servidor solta os botões dele. No navegador, `controls.ts` anota as teclas mesmo com o menu aberto e aceita a repetição do teclado, para quem volta de outra janela com a tecla apertada continuar andando.

Quando um teste online falha, `e2e` anexa um `entrada-N.json` por jogador: teclas, foco e quadros no navegador, as mensagens que passaram e o mago no servidor.

## Vida de uma sala

`lobby` → `match` → `over`, e de `over` direto para `match` na revanche.

- **Queda**: a luta para para os dois. Cada jogador tem 25 s de tolerância, somados na partida inteira. Quem estoura perde.
- **Volta**: o lugar é de quem tem o token, guardado em `sessionStorage`. Recarregar a página volta para a luta.
- **Rede que some sem avisar**: 5 s de silêncio na luta contam como queda.
- **Sala vazia**: apagada depois de 3 minutos.
- **História em dupla**: queda não para o jogo nem elimina; continuam valendo só o token e a sala vazia. Veja "Em dupla pela rede".
- **Reinício do servidor no meio da luta**: a luta se perde e os dois voltam para a sala.

## Conteúdo

Um mago é um arquivo em `packages/sim/src/content/mages` que combina efeitos declarados em `content/types.ts`: projétil, área, muro, investida, teleporte, invocação, estado, cura e volta no tempo. Um mapa é uma grade ASCII e uma lista de mecânicas. O bot usa a dica `ai` de cada habilidade, então joga com qualquer mago.

### Quem navega

`sails` num mago é a velocidade dele em água e lava, em relação ao chão seco. Quem tem esse campo não é freado nem ferido por elas, e a investida cresce 20% ali. `liquidAt` diz o que é líquido: água, rio fundo, lava, maré cheia e as poças da história; gelo e abismo não são. Magia de fogo, barril e pedra do Vulcão ferem como em qualquer lugar. O bot do Roberson prefere esses terrenos, e o rival não o segue para a lava.

## Suprema

A regra está em `engine/charge.ts` e os números em `ULT`, em `constants.ts`. Três campos do mago guardam tudo: `uc` (carga, de 0 a 100, que passa de uma rodada para a outra), `us` (a suprema ainda está em curso; na história, a barra descansa) e `ud` (dano que a suprema atual já deu). No x1, cada ponto de dano causado vale 0,34 de carga, cada ponto sofrido 0,41 e cada segundo de luta 0,1. Com isso, em 4.032 partidas entre bots difíceis (`npx tsx tools/barra.ts 4032`), a primeira suprema sai aos 30,9 s de luta (mediana), em 57% das vezes de quem está atrás em vida, e há 1,9 por partida somando os dois magos. A Crona vence 66%, e os outros ficam de 43% a 50%. Duas do mesmo mago na mesma rodada quase não acontecem: uma rodada comum rende menos de 100 de carga.

- **Encher, no x1:** apanhar rende uns 20% a mais que bater, para quem está perdendo ter como virar. Dano do cenário não conta para ninguém, nem o fogo que ele deixa (`by: 'arena'` na queimadura). O que o escudo absorve também não conta.
- **Depois de usar, no x1:** a barra zera e volta a encher na hora. O dano da própria suprema, com invocações, queimadura e o acumulado do tempo parado, só enche a barra de quem apanha. Se a barra encher com a suprema anterior ainda em curso, a nova espera: `settleUlts` solta a trava quando some a última área, tiro ou invocação.
- **Na história:** a carga é outra (`STORY_CHARGE`: 0,5625 por ponto causado e 0,1875 por ponto sofrido), e a barra fica parada 12 s depois do uso (`ULT_REST`).
- **Soltar:** 1 s de conjuração, à vista de todos. Atordoamento ou encanto nesse tempo cancela e deixa no máximo 50 na barra.
- **Teto:** as áreas, invocações e tiros de uma suprema somam no máximo 60 de dano direto (`ULT_EFFECTS` diz quais são). A queimadura do dragão fica fora da conta e é pequena.
- **Espíritos do Roberson:** a área `crow_call` (e as do lobo e do cervo) marca de onde a criatura sai. Ela acompanha o rival durante o aviso, trava o rumo 0,4 s antes de partir (`RELEASE_LOCK`) e vira um projétil comum (`releases`). Escudo, muros e objetos a seguram; só o salto de saída passa por cima do cenário (`over`). Na tela, `render/spirits.ts`.
- **Aviso:** toda área de suprema que fere tem pelo menos 0,5 s de aviso no chão. `test/ult.test.ts` cobra isso, o teto e a sobrevivência de um alvo parado nas quatro arenas.

Uma zona com `scene: true` não fere: só marca onde e quando o espetáculo começou. `render/ult-view.ts` desenha tudo a partir dela e das zonas de dano, então quem reconecta no meio vê o quadro certo. Depois das criaturas, os avisos pendentes, os magos e os tiros são desenhados de novo por cima, para nada da luta sumir. Clarões grandes saem no máximo 2,7 vezes por segundo, somando os dois lados. Quem pede menos movimento recebe menos neve, sem tremor, e o close (`ui/cutin.ts`) aparece sem deslizar.

### Tempo parado

A última badalada da Meia-Noite é uma área com `halts: 2`. Se ela pega alguém, `engine/halt.ts` cria `state.halt`: dona, início, ticks que faltam e o acumulado de cada mago. O campo é opcional e JSON puro, então pausa, queda e volta não precisam de nada a mais.

| Caso | Regra |
|---|---|
| Escapar | A área tem raio 150, cai onde o rival está quando o aviso surge e avisa por 1,2 s. Fora dela, no ar ou invulnerável, o tempo nem para |
| Quem para | Tudo o que é hostil à dona (`stilled`): o mago, seus tiros, áreas e invocações. Conjuração, investida, recargas, mana, estados, escudo e queimadura continuam de onde pararam |
| O que mais para | Arena, objetos, morte súbita e relógio da rodada. Lava, runas e portais não agem em ninguém |
| Suprema do rival no meio | Pausa e continua depois |
| Dano | Fica em `halt.pile` e cai num golpe só no fim. Conta no teto de 60 da suprema, e o escudo o recebe primeiro |
| Morte | Só no fim. Se a dona cai antes, o relógio volta na hora e o acumulado cai |
| Retrocesso | Funciona durante a parada |
| Escondido | Quem é parado fica visível até o fim |
| Crona contra Crona | Param a arena e o relógio; as duas se movem e o dano é na hora |
| História | Aliado e segunda pessoa não param; os inimigos, sim |

Na tela, `render/time-view.ts` tira a cor do mundo e desenha de novo, em cores, quem não parou. A moldura de horas conta o tempo que falta, para ninguém achar que o jogo travou. Online, quem é parado sente na hora pela predição; a dona espera o servidor confirmar.

### Miragem

As cópias são invocações com `ai: 'double'`, e as regras estão em `engine/futures.ts`.

| Caso | Regra |
|---|---|
| Ataque | Cada Ponteiro da Crona sai também das cópias, para o mesmo ponto, com dano 2 na ida e 1 na volta. Volta para quem atirou e some se a cópia já se desfez |
| Trocar | Solte o botão e aperte de novo: ela troca com a cópia mais perto da mira, uma vez por uso, sem gastar mana |
| Cópia trocada | Fica onde ela estava, com a vida e o tempo que tinha |
| Quando vale | Presa em raiz (a raiz fica para trás) e no meio do básico. Atordoada, encantada, parada no tempo ou soltando outra magia, não |
| Invisibilidade | Acaba na troca, para as três aparecerem iguais |
| Movimento | Rodeiam o rival à distância de luta, sem entrar em parede ou lava |
| Tempo parado | As cópias andam e atacam, e o dano delas entra no acumulado |

Para o rival, dona e cópia têm o mesmo corpo, pose, luz, sombra, barra e nome. Mais três coisas poderiam entregar a verdadeira: a ajuda de mira escolhe entre as três (`sighted`), a câmera não se inclina para ela e, online, as cópias do rival são mostradas no mesmo atraso que ele (`doublesAt`). O dano ainda conta: quem leva 9 sabe que aquele tiro era dela. Como antes, o estado enviado diz qual é o mago, então um cliente adulterado saberia.

### Equilíbrio

`tools/basicos.ts` compara os ataques básicos com erro de mira e atraso de reação de gente, contra um alvo que desvia. Dano por segundo a 150, 300 e 450 px: a Crona foi de 5,1 / 0,2 / 0,0 para 3,7 / 1,7 / 1,7, no nível do Roberson (3,5 / 1,7 / 1,5).

Em 4.032 partidas entre bots difíceis (`tools/barra.ts`), a Crona vence 64,5%, o Roberson 50,7%, e os outros ficam entre 44% e 49%. O Roberson vai de 63% na Floresta a 30% nas Ruínas de Gelo. Os bots lutam perto e miram quase sem erro, então aproveitam mais do que uma pessoa os três tiros da Miragem.

As criaturas nascem em `tools/art/giants.ts` e viram uma folha por mago (`ult_<mago>.png`, de 7 a 25 KB), baixada junto com a dele.

## História

Uma dungeon é uma partida com o campo opcional `story` no estado; a luta online nunca o cria, só a sala de história (abaixo). `createDungeon` monta o estado e o mesmo `step` o avança. O herói é `mages[0]`, o mago salvo no capítulo é `mages[1]`, e os inimigos são invocações com o campo `e`.

**Dois magos.** `story.lead` diz quem a primeira pessoa conduz. `engine/story/duo.ts` entrega os comandos: quem não é conduzido fica com a segunda pessoa, se ela mandar `StoryBtn.Here`, ou com a IA (`partner.ts`). O mesmo arquivo cuida de troca, queda e volta, barca e pontes. A IA não resolve passagens nem abre a couraça do chefe: isso só vale para quem joga (`handled`).

**A Vela.** Com uma segunda pessoa e um mago só em campo (`!story.duo`), a entrada dela conduz `story.wisp` (`engine/story/wisp.ts`, números em `content/story/vela.ts`). Não é um mago: não tem vida, não é alvo, não abre sala nem altar e não se afasta do herói. Some quando a pessoa sai ou quando o segundo mago entra. Vale igual no mesmo computador e online.

**Em dupla pela rede.** Quem abre a sala pelo mapa manda o capítulo (`plan`: dungeon, livros e fogueira, conferidos por `saneSave` e `saneBoons`). Aí a sala vira de história: `room.ts` cria um `Quest` (`apps/server/src/quest.ts`) em vez de uma luta.

- **Lugares.** `inputs[0]` é a primeira pessoa e conduz `story.lead`; `inputs[1]` é a segunda, e só o servidor põe `StoryBtn.Here`. Quem cai deixa o mago com a IA. Se foi a primeira pessoa, a outra passa a ser a primeira sem trocar de mago (`sit`). Ninguém perde por queda, e o lugar vazio é de quem abrir o link.
- **Paradas.** Em `CURTAINS` estão os momentos que podem abrir cena ou carta. A dungeon para, o servidor pergunta (`hold` com `ask`) e cada navegador responde `busy`. Menu aberto também é `busy`. Quem está pronto espera no máximo 90 s (`PATIENCE`).
- **O que viaja.** `q` leva o estado sem o mapa, só os objetos que mudaram para aquele jogador, e as gravações do Relógio só quando trocam. São uns 35 a 50 KB/s por pessoa. Evento novo que abre janela no cliente precisa entrar em `CURTAINS`.
- **Cliente.** `game/online-story.ts` herda a predição do x1 e prevê só o mago desta pessoa. `StoryMode` recebe a sessão online ou a local pela mesma interface, `StoryPlay`.
- **Progresso.** Capítulo vencido e fragmentos valem para os dois, cada um no seu navegador. A fogueira fica com o anfitrião, e a sala guarda uma cópia para sobreviver a um reinício. Quem cai antes do golpe final e volta com o seu token vê o fim (`over` em `quest`).

- **Dados** em `content/story`: etapas, ondas e portas (`cripta.ts`, `floresta.ts`, `vulcao.ts`, `ruinas.ts`, `torre.ts`, `relogio.ts`, `parque.ts` e `gramado.ts`, com a grade montada por `layout.ts`), inimigos (`foes.ts`, `companhia.ts`, `bigorna.ts`, `quebra-gelo.ts`, `dinamo.ts`, `cronometro.ts`, `brinquedos.ts`, `ursao.ts`, `guardas.ts`, `barao.ts`), relíquias e melhorias (`relics.ts`), capítulos (`index.ts`).
- **Mapa e Santuário.** O `style.css` vale para o jogo inteiro: antes de criar uma classe, procure se o nome já existe (`.fala` é a legenda das cenas, `.lugar` é o nome da sala no painel). `ui/chapter-map.ts` é a tela da história: focar um lugar já o escolhe, e os botões são sempre os mesmos, para o foco não se perder. `ui/backdrop.ts` desenha o cenário de cada lugar. Num capítulo aberto e não vencido, `ui/captive-view.ts` põe no lugar do mago livre o chefe e a prisão dele, desenhados em `story/cativos.ts` (uma entrada por capítulo; sem ela, aparece só o mago). `ui/santuario.ts` é a biblioteca em que se anda, com as medidas em `story/santuario-plan.ts`, usadas também por `tools/art/library.ts`; `ui/estante.ts` é a estante aberta. As melhorias (`BOONS`) têm `shelf`: a 0 é a mesa e vale sempre; a `n` abre com o capítulo `n` vencido, e só os livros em `Progress.carry` (até `CARRY`) chegam à dungeon, por `packed`. Estante de capítulo novo: três `BOONS` com o `shelf` dele, as capas em `BOOK_IDS` e a fala em `KEEPERS`.
- **Motor** em `engine/story`: `story.ts` conduz as etapas, `foes.ts` os inimigos e o chefe, `gifts.ts` as relíquias, `plates.ts` as placas, `forge.ts` a oficina do Vulcão (ferro frio, em brasa e rachado, esteiras, ponte que arde, tenaz e as chamas que reacendem a Ignara em `story.ember`), `ice.ts` o lago das Ruínas (cada célula de gelo é um objeto do mapa que racha, abre e volta a congelar, pilastras, vento, o navio que encalha, e a parte em que só a Nívea luta, em `story.sunk`), `current.ts` a Torre (o pulso do cobre e da água, o gelo que o corta, relés e urnas, o condensador que engole tiros, a sobrecarga do Dínamo, a luta no escuro em `story.dark` e `story.spot`, e o oitavo raio), `siren.ts` o Relógio (o turno em `story.turn`, com a gravação que vira eco, o carimbo, as alavancas que o eco segura, pontes, roldanas e engrenagens) e `clock.ts` o Cronômetro (o que ele fez num turno se repete no seguinte, por `story.clock`; a barra que enche de novo é `rewind()`, e as medidas são as constantes do alto do arquivo). Vencida a sala, três almas (`story.offer`) entram por um canto da tela, prostram-se e trazem uma relíquia cada; `v` negativo é o tempo que falta, e o cortejo é desenhado por `soul-view.ts`, e a porta só abre depois da escolha. As falas das almas (`souls` e `pleas`) ficam em `tales.ts`. Cenas já vistas são puladas na mesma tentativa; ao refazer uma, troque o `cut` da dungeon para que todos a vejam. Tudo que a tela precisa contar sai como evento `story`. O Parque são `perfume.ts` (a névoa em `story.mist`, quem sorri e quem amarga, o Beijo, a torneira e o guarda da porta) e `hug.ts` (o Ursão em `story.hug`: a arena é o espaço entre os braços).
- **Cliente** em `story/`: `story-mode.ts` ouve esses eventos e decide mapa, cena, janela e HUD. `ui/cine.ts` toca cenas; `tales.ts` reúne o que muda de uma dungeon para outra (cenas, falas, dicas, música), e `cripta-cenas.ts`, `floresta-cenas.ts`, `vulcao-cenas.ts`, `gelo-cenas.ts`, `torre-cenas.ts` e `relogio-cenas.ts` são as cenas, com `talks` e `cries` para o que se diz sem parar o jogo; `mage-card.ts` apresenta um mago e serve para todos. O Lenhador-Mor é um boneco de peças: `render/mor.ts` monta e interpola as poses, `render/mor-fight.ts` escolhe a pose pelo golpe em curso (`foeClock`), e as cenas de `mor-cenas.ts` usam o mesmo boneco. A Bigorna segue o mesmo desenho em `bigorna.ts`, `bigorna-fight.ts` e `bigorna-cenas.ts`, e o Quebra-Gelo em `quebra-gelo.ts`, `quebra-gelo-fight.ts` e `navio-cenas.ts`, o Dínamo em `dinamo.ts`, `dinamo-fight.ts` e `dinamo-cenas.ts`, e o Cronômetro em `cronometro.ts` e `cronometro-fight.ts`, com o resto do capítulo em `clock-view.ts`. A corrente é desenhada por `current-view.ts`. Num capítulo com `escort`, quem entra como parceiro dá o lugar ao mago salvo no resgate. O Parque usa `render/park-view.ts` para o lugar, `render/ursao.ts` e `ursao-fight.ts` para o chefe, e as cenas estão em `parque-cenas.ts`, `amora-cenas.ts`, `ursao-cenas.ts` e `parque-fim.ts`, com o palco comum em `parque-palco.ts`.
- **O Gramado** tem estado próprio em `story.lawn`, com a etapa em `stage`: `salas`, `encaixes`, `metade`, `roda`, `duelo`, `mais`, `volta`, `cais`. No motor, `posts.ts` cuida das rodas, dos postos e do vapor, `lawn.ts` da luta pelos encaixes e da roda, e `duel.ts` do duelo e da caminhada. Do duelo em diante o Barão é `mages[1]`, e não um inimigo de `sums`. Antes dele, a segunda pessoa tem 10 segundos (`duel.ask`) para responder com `StoryBtn.Play` ou `StoryBtn.Pass`. No cliente, `gramado-modo.ts` liga cada acontecimento à sua cena e fala (`gramado-falas.ts`), e `story-mode.ts` só lhe empresta a tela. Um plano com `part: true` começa outra parte de uma cena comprida, e pular leva até ela.
- **Memória do Gramado**: o capítulo pede quase o dobro das folhas dos outros. `gramado-folhas.ts` diz quais cada parte usa, e `StoryMode.tidy()` solta as demais quando a parte muda. O chão vem em pedaços (`render/ground-pieces.ts`), e só os que a vista toca são pintados. `folhas.test.ts` confere as cenas e o tamanho.
- **O gramado no x1** é a arena `gramado`. `myMaps()` só a mostra a quem venceu o último capítulo, e o sorteio usa `DRAWN_MAPS`, sem ela.
- **Progresso**: `story/progress.ts`, em `localStorage`. "Apagar dados salvos", nos Ajustes, é `ui/wipe.ts`: chave nova no navegador entra na lista de lá. A fogueira guarda a tentativa, e os fragmentos ficam mesmo na queda. Mexeu nos objetos do mapa de uma dungeon? Suba `PLAN`, porque a tentativa guarda índices deles. O código `BM1-` leva o progresso a outro navegador e passa por `sane()`, que não confia em nada.
- **Magos no x1**: um mago só fica preso quando o capítulo que o liberta existe (`freeMages`). Quem escolhe é o navegador de cada um; o servidor não confere.
- **Equilíbrio**: `STORY` em `relics.ts` aumenta só o dano que o jogador recebe e reduz o roubo de vida; o x1 não muda. A fogueira cura uma vez e depois só guarda. `npx tsx tools/dungeon.ts 11 .2 floresta` joga a dungeon com pilotos de várias habilidades.

## Entrada e controles
Todo aparelho vira a mesma intenção, `{ b, a, d }`. A simulação, o servidor e o protocolo não sabem o que é um controle.

| Arquivo em `input/` | O que faz |
|---|---|
| `pad-layout.ts` | Traduz qualquer aparelho para a ordem padrão de botões. Controle sem `mapping: "standard"` usa o perfil feito no assistente |
| `pads.ts` | `Pads`: lê todos uma vez por quadro, guarda perfis por modelo no navegador e separa ações de menu (`onUi`) de golpes (`read`) |
| `pad-aim.ts` | Analógicos viram ângulo e distância, com a ajuda leve de mira. Só recebe o que o jogador já vê |
| `seats.ts` | `Seats`: que aparelho senta em cada lado. Um aparelho nunca ocupa os dois |
| `controls.ts` | `Controls`: junta tudo com teclado, mouse e toque |
| `touch.ts` | `TouchPad`: os dedos. Os botões são só a área do toque; o desenho é o quadro da magia no placar, que o CSS leva para o mesmo lugar |
| `touch-aim.ts` | A mira do toque: arrastar manda, toque seco mira em quem está à vista |

**Intenção de um jogador.** Uma `InputSource` é `(aimer) => Input`, chamada uma vez por tick:

```ts
const p1 = controls.solo;     // sozinho: segue o último aparelho usado, e troca no meio da luta
const p2 = controls.seat(1);  // lado 1: quem estiver em controls.seats.who[1], lido a cada tick
controls.enabled = true;      // luta: botões viram golpes. false: viram ações de menu e nada chega à sessão
p1({ me, foe, hidden });      // foe só serve à ajuda de mira; hidden desliga a ajuda
```

**Tela navegável.** Uma `section.screen` com botões comuns já funciona: `Nav` anda pela posição na tela (para os lados, primeiro a mesma linha; para cima e para baixo, a linha mais próxima; `[data-side]` só se alcança pelos lados), confirma com `click()` e volta clicando em `[data-back]`. `.main` recebe o primeiro foco, e `[data-del]` atende o botão da esquerda. Campo de texto abre o teclado na tela. Só a última `.screen` de `#ui` é navegada.

```ts
this.screen(h('section', { class: 'screen center' }, h('button', { class: 'main', onclick: go }, 'Jogar'), h('button', { 'data-back': '', onclick: () => this.menu() }, 'Voltar')));
this.raw = (token, act) => { /* opcional, depois de screen(): cada aparelho fala por si, como nos dois cursores */ };
```

**Pausa e queda.** Na luta, Start chama `togglePause()`. `pads.onLost(i)` chama `padLost` em `app.ts`: em sessão local, `waitFor(lado)` pausa e espera o mesmo controle ou outro aparelho; online, avisa e a entrada vai a zero. Perder o foco também zera, e botão preso só volta a valer depois de solto. `glyph` e `slotGlyphs` (`ui/glyph.ts`) desenham os botões da família do controle; `relabel()` os troca quando o aparelho muda.

## Desenho

`tools/art` desenha tudo com código. Cada mago é uma função `(direção, pose) → pixels`, em que a pose diz onde estão mãos, cajado, tronco e pernas naquele quadro. O resultado sai em folhas PNG e em `atlas.json`, e vai para o git: jogar não exige gerar a arte.

Cada mago tem oito direções: cinco corpos desenhados (`DIRS`, em `pose.ts`) e três espelhados. Dentro de cada uma, braço e cajado param em três ângulos, o que dá 24 em volta. No cliente, `facing.ts` escolhe o corpo pela mira, com uma folga nas fronteiras para não tremer, e o passo (para a frente, para trás ou de lado) pelo movimento. `atlas.json` guarda onde fica a ponta de cada cajado: o tiro é desenhado saindo dali e em 0,14 s alcança a posição da simulação, que não muda. A folha de cada mago tem uns 300 a 470 KB e só é baixada quando ele é escolhido ou aparece.

Em tempo de jogo, `scene.ts` desenha chão, objetos e magos ordenados pela altura, depois partículas, e por último multiplica uma camada de luz com metade da resolução. O que se repete já vem pintado: focos de luz por tamanho, bordas de aviso e a geada da tempestade. O líquido só é desenhado nos blocos em que o chão é vazado (`poolsOf`). Na vista larga do Ursão, `Strain` (`pace.ts`) mede o ritmo; se ele fica abaixo de 36 quadros por segundo, a câmera passa a `soft` e pinta metade da largura e da altura, suavizada, até a página fechar.

Cada mago sai em duas resoluções da mesma função: a da arena e um cartaz três vezes maior, para menus, entrada e resultado. A fonte dos títulos (`display-font.ts`) também nasce aqui, de traços de pena unidos num contorno só.

## Telas

`app.ts` mostra uma tela por vez em DOM, por cima de um véu de névoa (`ui/veil.ts`) e da arena. `Portrait` anima os cartazes. As entradas pela lateral ficam em `ui/entrance.ts`: cada uma é uma função do tempo, usada na seleção e na tela de VS, e `Scene.arrive()` faz a versão curta na arena, ainda dentro da contagem. Quem pede menos movimento vê só a pose final. Ao abrir a seleção, os magos já marcados também entram, um depois do outro, uma vez por abertura (`ui/cue.ts` decide quando). A entrada é só desenho: escolher outro mago, confirmar ou receber a escolha do rival nunca espera por ela. A entrada "VS" cobre os 2 primeiros segundos da contagem que já existia, então não atrasa ninguém, e qualquer tecla ou toque a dispensa. Quem pede menos movimento ao sistema vê uma pose parada no lugar.

## Som

O jogo não carrega arquivo de áudio. `sfx.ts` são os efeitos. A música tem duas partes: `score.ts` é a partitura (melodia, acordes, respostas do coro e seções, em texto) e `song.ts` são os instrumentos que a tocam: flauta, coro, harpa, sinos, baixo e tambores. Menu e arenas tocam o mesmo tema com andamento, tom e percussão próprios, em `ARRANGEMENTS`. Vitória, derrota e confirmação da escolha citam o tema. O clima é lento e sombrio: fim de frase no modo frígio (o mi bemol), baixo preso no ré, coro grave, sinos fundos e tambores em meio tempo. As notas são agendadas alguns segundos à frente, então a volta não tem emenda, e a música para com a aba escondida. `npx tsx tools/listen.ts <pasta>` confere no áudio cada nota da melodia contra a partitura e mede pico, volume, estalos, peso dos graves, o volume de cada família de instrumentos (a mixagem está em `MIX`) e se a melodia sobrevive numa caixa pequena.

## Testes

| Onde | O que prova |
|---|---|
| `packages/sim/test` | Regras, carga e jogo limpo das supremas, tempo parado, as 35 habilidades, objetos, mecânicas dos mapas, determinismo |
| `packages/protocol/test` | Mensagem malformada não passa |
| `apps/server/test` | Entrada, luta, queda, volta, abandono e revanche, sem rede |
| `apps/client/test` | Predição com atraso simulado de até 150 ms por sentido; teclado; controle (zona morta, bordas, dois aparelhos, queda, tradução, perfis); direção do corpo, passo e mira interpolada; partitura |
| `packages/sim/test/duo.test.ts` | Troca, segunda pessoa, barca, pontes, escudo e couraça na Floresta |
| `packages/sim/test/forge.test.ts` | Ferro quente e frio, água, prensas, ponte que arde, a Bigorna e a chama da Ignara no Vulcão |
| `packages/sim/test/ice.test.ts` | Gelo que racha, fogo que derrete, água que vira chão, vento, o Quebra-Gelo e o inverno da Nívea |
| `packages/sim/test/current.test.ts` | Cobre e água que dão choque, gelo que corta, relés, condensador, e as três partes da luta do Dínamo |
| `packages/sim/test/story.test.ts` | Etapas, portas, inimigos, relíquias, chefe, e um piloto que termina a dungeon |
| `e2e` | Navegadores de verdade contra o servidor de verdade |

## No celular

`phone.ts` cuida do que só existe ali: tela cheia e deitada no primeiro toque, tela acesa, pausa ao ir para o fundo e o voltar do sistema, que abre a pausa em vez de fechar o jogo. Quem sai da tela cheia de propósito só volta por "Tela cheia". Nada disso roda fora de aparelho de toque.

`moldura.ts` mantém o jogo deitado desde a abertura. O navegador só trava a rotação depois de um toque, em tela cheia; até lá, e sempre no iPhone, a página de fora gira o jogo, que roda num `iframe` com medidas de tela deitada. Tela cheia, endereço e histórico são da página de fora: use `page`, não `window`. Com `?debug` não há moldura.

`public/sw.js` guarda o jogo para abrir sem internet. Com internet, a rede vem sempre primeiro, então ninguém fica numa versão velha. A lista de arquivos e a versão são escritas por `vite.config.ts` na montagem; em `npm run dev` ele não existe. A instalação não baixa nada: `offline.ts` pede um arquivo por vez (`guardar`), e só fora da luta, para o download não disputar com o jogo. A página inicial é a última, então só há jogo sem internet quando está tudo guardado.

`render/sheets.ts` guarda as folhas de desenho que chegam durante o jogo. Ao entrar num capítulo ou numa luta, `keep` solta as que não são dele; antes, quem passava pelos sete capítulos terminava com mais de 900 MB de imagens abertas. O que cada capítulo usa está em `sheetsFor`, em `story/tales.ts`, e `folhas.test.ts` roda todas as cenas para conferir. Os cartazes das cinemáticas se dividem por capítulo em `tools/art/pages.ts`, e nenhuma folha passa de 4.096 pontos, o limite de muitos celulares. Cartaz novo em cena: marque a folha lá e rode `npm run art`.

`pace.ts` segura em 60 quadros por segundo a tela de toque de 110 Hz ou mais, porque a simulação roda a 30 e o resto só gastaria bateria; no computador não há limite. `meter.ts` mede os quadros, e `ui/meter-view.ts` mostra as medidas quando o jogador liga o medidor em Ajustes. Nada é enviado: ele copia o texto se quiser.
