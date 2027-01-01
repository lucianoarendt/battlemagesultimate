# BattleMages

**[Jogar agora](https://battlemages.luciano-arendt.workers.dev)**

**Duelo de magos 1v1, online, no navegador.** Escolha um mago, mande o link para um amigo e vença duas rodadas.

> **In English:** a 1v1 wizard duel that runs in the browser, with online rooms, bots, gamepad support and two local players on any mix of keyboard and gamepads. The server runs the match, the client predicts it, and all art and sound are made by code in this repo. Run it with `npm install` and `npm run dev`. The game, the docs and the commits are in Brazilian Portuguese.

![Menu](docs/capturas/menu.png)

![Uma luta entre dois bots](docs/capturas/luta.gif)

Cada mago entra em cena do seu jeito:

| | | |
|---|---|---|
| ![Necromante sai das sombras](docs/capturas/entradas/necromante.gif) | ![Roberson chega de barca na névoa](docs/capturas/entradas/roberson.gif) | ![Voltaire chega num raio](docs/capturas/entradas/voltaire.gif) |
| ![Ignara freia em cima da hora](docs/capturas/entradas/ignara.gif) | ![Nívea escorrega no gelo](docs/capturas/entradas/nivea.gif) | ![Amora chega aos pulinhos](docs/capturas/entradas/amora.gif) |

## Jogar no seu computador

Precisa do [Node](https://nodejs.org) 22.19 ou mais novo e do Git. Não precisa de conta em lugar nenhum.

```
git clone https://github.com/lucianoarendt/battlemagesultimate.git
cd battlemagesultimate
npm install
npm run dev
```

O jogo abre em http://localhost:5173. Se a porta estiver ocupada, defina `BM_PORT` (jogo) ou `BM_API_PORT` (servidor de salas) antes do último comando.

Para testar o online sozinho, clique em **Criar sala** e abra o link numa janela anônima.

## O que tem

| Mago | |
|---|---|
| **Necromante**, o Primeiro Mago | Ergue esqueletos e rouba vida |
| **Roberson**, o Barqueiro Corcunda | Flechas, raízes que prendem e uma barca funerária que atropela. Na água e na lava ele corre mais, e a lava não o queima |
| **Ignara**, a Forja Viva | Fogo que explode, queima e fica no chão |
| **Nívea**, a Última Geada | Esfria o rival até congelar |
| **Voltaire**, o Para-Raios | Faíscas que ricocheteiam e raios que caçam |
| **Crona**, a Relojoeira do Vazio | Atrasa o rival, abre futuros possíveis, volta no tempo e para o relógio |
| **Amora**, a Maga do Amor | Corações que perseguem, um beijo que encanta e cura |

![Animação de escolha de cada mago](docs/capturas/animacoes.png)

Cada um se desenha em oito direções, e o cajado aponta para onde ele mira:

![Os sete magos nas oito direções](docs/capturas/direcoes.png)

Cada um tem ataque básico, três habilidades e uma suprema.

### Supremas

A suprema não tem recarga: ela se conquista. A barra embaixo da vida começa vazia e enche com o dano da luta e quase nada com o tempo, então fugir não carrega. No x1, apanhar enche um pouco mais que bater, e quem está atrás costuma soltar a primeira. O que você juntou passa para a rodada seguinte. Depois de usar, a barra volta a encher na hora, só que a própria suprema não ajuda: ela enche a barra de quem apanha dela. O mais comum é cada mago soltar uma por partida. Em lutas entre bots difíceis, a primeira sai lá pelos 30 segundos de combate.

Barra cheia brilha e toca um sino, na sua tela e na do rival. A conjuração leva 1 segundo: se te congelarem ou encantarem nesse tempo, a suprema falha e metade da barra se perde. Todo golpe aparece antes no chão, e nenhuma suprema derruba sozinha quem está com a vida cheia.

| | |
|---|---|
| ![Um dragão de fogo atravessa a arena e deixa um rastro em chamas](docs/capturas/supremas/ignara.gif) **Dragão da Forja**, de Ignara | ![Um colosso de gelo no meio da nevasca](docs/capturas/supremas/nivea.gif) **Colosso da Nevasca**, de Nívea |
| ![Um portão solta mãos gigantes e um ceifador](docs/capturas/supremas/necromante.gif) **Portão dos Mortos**, do Necromante | ![Uma árvore-caveira cercada de raízes solta corvos, lobos e um cervo de névoa](docs/capturas/supremas/roberson.gif) **Floresta Amaldiçoada**, de Roberson |
| ![Um gigante de nuvens lança raios](docs/capturas/supremas/voltaire.gif) **Avatar da Tempestade**, de Voltaire | ![O relógio bate meia-noite, a arena perde a cor e o rival congela até os golpes caírem juntos](docs/capturas/supremas/cronos.gif) **Meia-Noite**, de Crona |
| ![Um cupido gigante faz chover corações](docs/capturas/supremas/amora.gif) **Cupido Colossal**, de Amora | |

Na **Meia-Noite**, a última badalada fecha um segundo relógio sob o rival. Dá 1,2 segundo para sair de dentro dele, andando ou com a habilidade de fuga; quem sai, no ar ou invulnerável, escapa. Quem fica para no tempo por 2 segundos, junto com as magias dele, a arena e o relógio da luta. Só ela se move, e tudo o que acertar cai de uma vez quando o tempo volta, dentro do limite de dano das supremas.

| |
|---|
| ![Crona se divide em três, as três atacam, e ela troca de lugar com uma cópia](docs/capturas/miragem.gif) **Miragem**, de Crona: dois futuros iguais a ela atacam junto, e um segundo aperto troca ela de lugar com um deles |

### Arenas

| Arena | O que muda a luta |
|---|---|
| **Floresta** | Cogumelos que arremessam e arbustos para se esconder |
| **Cripta** | Altares que soltam almas e espinhos ritmados |
| **Vulcão** | Maré de lava e pedras que caem |
| **Ruínas de Gelo** | Chão que escorrega e espelhos que devolvem magias |

Barris explodem, cristais devolvem mana, portais ligam os lados e runas dão poder.

**Modos:** sala por código ou link, partida rápida, treino contra bot em três níveis e dois jogadores no mesmo computador, com teclado e controle, dois controles ou um teclado só. Se a internet de alguém cair no meio da luta, ela espera até 25 segundos.

| ![Escolha de mago](docs/capturas/selecao.png) | ![Entrada da partida](docs/capturas/entrada.png) |
|---|---|
| ![Arena da Floresta](docs/capturas/arena-floresta.png) | ![Arena da Cripta](docs/capturas/arena-cripta.png) |
| ![Arena do Vulcão](docs/capturas/arena-vulcao.png) | ![Ruínas de Gelo](docs/capturas/arena-gelo.png) |

## Modo história

Fábricas cercam a colina, a Companhia Caldeira caça magos para queimar, e o Necromante acorda na própria cripta. Sete capítulos estão prontos.

**A Cripta:** sete etapas com ondas de inimigos, portas, altares, um caminho opcional, almas que reconhecem o seu rei e oferecem relíquias, uma fogueira que guarda a tentativa e o Carcereiro no portão.

**A Floresta:** cavaleiros e mercantes derrubam a mata para alimentar uma fábrica a vapor, e o Roberson está preso na serraria. Depois do resgate são dois magos em campo: um botão troca de um para o outro, e a IA assume quem você soltar. Raízes viram pontes, a barca cruza o rio e esqueletos seguram as comportas. No fim, três máquinas se juntam no Lenhador-Mor. Com um segundo controle, outra pessoa joga com o outro mago.

**O Vulcão:** a Companhia roubou as chamas das lareiras de uma vila de ferreiros e as trancou em armaduras. Ferro frio quase não sente golpe; perto do fogo fica em brasa e amolece; molhado em brasa, racha. O Roberson cruza a lava de barca e, na fornalha-mãe, dá o lugar à Ignara. As chamas salvas forjam as relíquias, e no fim espera a Bigorna, feita com todo o ferro da vila e com o sino no lugar da cabeça.

**As Ruínas de Gelo:** as pessoas guardavam no lago a lembrança de quem perderam, e a Companhia serra o gelo para esfriar as suas máquinas. O gelo fino racha debaixo de quem para, o fogo da Ignara abre passagem e buracos, e a Nívea, depois de salva, põe chão onde há água. O próprio lago ergue as relíquias. No fim, o Quebra-Gelo leva o Necromante para o fundo, e a Nívea luta sozinha até o inverno voltar.

**A Torre dos Raios:** a Companhia queima as perguntas de uma cidade e devolve respostas prontas em vidros acesos. O cobre avisa em âmbar e depois dá choque, o gelo da Nívea corta a corrente, e a Faísca do Voltaire religa relés e elevadores. Lâmpadas com perguntas de criança trazem as relíquias. No fim, o Dínamo engole os tiros e os devolve, a luz se apaga, e no escuro ele só enxerga o que brilha.

**O Relógio Partido:** uma sirene devolve a cidade ao começo do mesmo dia, mas não devolve quem vive nela. O seu eco repete o que você fez no turno que passou, um carimbo o faz trabalhar para a Companhia, o Retrocesso da Crona reergue pontes, e a Bolha segura o que a sirene levaria. No fim, o Cronômetro volta a própria barra uma vez, e sair de lá pede os dois magos, cada um numa alavanca.

**O Parque Encantado:** a Companhia engarrafou o amor e o vende num parque onde todos sorriem. O Necromante chega sozinho, e quem respira o perfume dos frascos sorri, bate em quem estiver ao lado e fica amargo quando a névoa passa. Salva a Amora, o Beijo dela abre as portas de quem parou de sorrir. No fim, o Ursão aperta a arena com os próprios braços, e a luta não termina com um golpe.

**O Gramado:** o último capítulo, na sede da Companhia. Nada lá dentro funciona sem alguém no posto: cada porta só fica aberta enquanto um mago fica na roda dele, e em cada ala você deixa um amigo para trás. O Barão Caldeira espera no fim, num gramado com sebe em volta, e a última luta tem as regras do primeiro jogo: só o orbe, cinco acertos. Em dupla, a segunda pessoa pode jogar com ele. Quem termina ganha o gramado como arena do x1.

**Em dupla:** no mesmo computador, com um segundo controle, ou online. No mapa da história, escolha um capítulo, clique em **Jogar em dupla online** e mande o link. Seu amigo joga com o outro mago, mesmo sem ter começado a história, e o capítulo vencido vale para os dois. Se um cair, a IA assume o mago dele até ele voltar. Onde só há um mago em campo, que é a Cripta inteira e a Floresta e o Parque até o resgate, a segunda pessoa é a **Vela**, a alma que velou o Necromante por mil anos. Ela voa, nada a acerta, solta fagulhas fracas e, de perto, amortece um golpe de tempos em tempos.

Os fragmentos de alma compram melhorias que valem só na história. Elas são livros do Santuário, uma biblioteca em que se anda com o Necromante. Cada capítulo vencido abre mais uma estante, e em cada viagem cabem três livros das estantes.

![A chegada à Cripta](docs/capturas/historia/abertura.jpg)
![As almas oferecem três relíquias](docs/capturas/historia/almas.jpg)
![A luta com o Carcereiro](docs/capturas/historia/carcereiro.jpg)
![Dois jogadores na Floresta](docs/capturas/historia/dupla.jpg)
![O Lenhador-Mor](docs/capturas/historia/lenhador-mor.jpg)
![A Ignara na fornalha-mãe](docs/capturas/historia/ignara.jpg)
![A Bigorna](docs/capturas/historia/bigorna.jpg)
![As Ruínas de Gelo](docs/capturas/historia/gelo.jpg)
![O Quebra-Gelo](docs/capturas/historia/quebra-gelo.jpg)
![A apresentação do Voltaire](docs/capturas/historia/voltaire.jpg)
![O Dínamo](docs/capturas/historia/dinamo.jpg)

Cada capítulo liberta um mago para o duelo. Um mago só fica preso quando o capítulo dele existir. O progresso mora no navegador e pode ir para outro por um código.

## Controles

| | Mouse e teclado | Só teclado | Jogador 2, no mesmo teclado | Controle (PlayStation / Xbox) |
|---|---|---|---|---|
| Andar | WASD | WASD ou setas | Setas | Analógico esquerdo ou direcional |
| Mirar | Mouse | Para onde anda | Para onde anda | Analógico direito |
| Atacar | Clique | F | K | R2 ou R1 / RT ou RB |
| Habilidade 1 | Q | G | J | L1 ou quadrado / LB ou X |
| Habilidade 2 | E | H | L | L2 ou bola / LT ou B |
| Mobilidade | Espaço | Espaço | M | xis / A |
| Suprema | R | T | I | triângulo / Y |
| Travar a mira | | | | L3 |
| Pausa | Esc | Esc | Esc | Start |

`N` liga e desliga o som, `Esc` abre o menu.

### No celular

O jogo já abre deitado, e entra em tela cheia no primeiro toque (no iPhone, use Compartilhar, Adicionar à Tela de Início). O polegar esquerdo anda a partir de onde pousar. Segurar o da direita ataca quem está à vista; arrastar escolhe o lado, e a mira gruda em quem estiver por ali. As magias seguem a mesma ideia: tocar mira sozinho, arrastar aponta, e elas saem ao soltar. Em Ajustes, "Botões na tela" muda a transparência. Com um controle ligado, os botões somem da tela. Em Ajustes dá para instalar o jogo, e depois da primeira visita a história e o treino abrem sem internet.

### Com controle

Ligue o controle e aperte um botão: o navegador só o enxerga depois disso. Todos os menus funcionam com ele, do nome ao código da sala, e dá para trocar entre teclado e controle no meio da luta.

| ![Cada jogador entra com o seu aparelho](docs/capturas/controle-entrar.png) | ![Dois cursores na escolha de magos](docs/capturas/controle-cursores.png) |
|---|---|
| ![Assistente de configuração](docs/capturas/controle-assistente.png) | ![Luta com dois controles](docs/capturas/controle-luta.png) |

- **Dois jogadores aqui:** cada um aperte um botão no seu aparelho para entrar. Se um controle cair, a luta local pausa e espera ele voltar, ou outro aparelho assumir.
- **Controle que o navegador não conhece**, como muitas cópias de PS2: um assistente pede um botão por vez e guarda a resposta. Se os analógicos não responderem, aperte o botão Analog.
- **Sem analógico direito:** a mira segue o passo, R1 trava a direção, e a barra embaixo da tela mostra os botões, que mudam.
- **Ajustes > Testar e configurar controle:** ver os botões ao vivo, trocá-los, escolher os desenhos, calibrar analógico gasto e copiar um diagnóstico.
- **Nintendo:** vale a posição. O botão de baixo (B) confirma e o da direita (A) volta; dá para inverter.
- A mira tem uma ajuda leve, só no controle, que dá para desligar. O personagem anda em oito direções, sempre na mesma velocidade.

| Controle | Situação |
|---|---|
| Qualquer um, na mão | **Ainda não testado em controle real** |
| DualShock 4, Xbox 360, Switch Pro, chip DragonRise `0079:0006` (comum em cópias de PS2), outro sem mapeamento com gatilho em eixo, arcade sem analógicos | Testado por simulação |
| Xbox One e Series, DualShock 3, DualSense, Joy-Cons em par, 8BitDo e outros que o navegador marca como padrão | Deve funcionar direto |
| Genéricos, adaptadores e o que mais chegar sem mapeamento | Deve funcionar pelo assistente |

## A história

BattleMages nasceu em 2017 como trabalho de uma disciplina do ensino médio. Em 2023 voltou, refeito em Java, para uma disciplina de orientação a objetos na faculdade: [battlemagesserver](https://github.com/lucianoarendt/battlemagesserver). Esta é a terceira vida do jogo, escrita do zero com a ajuda do Claude Code. O Necromante e o Roberson estão nele desde o começo.

## Como funciona

- **`packages/sim`** tem as regras, puras e determinísticas. O servidor e o navegador rodam o mesmo código.
- **`apps/server`** roda cada sala num Durable Object da Cloudflare e decide o que acontece. O navegador só envia botões e mira.
- **`apps/client`** adianta o próprio mago enquanto a resposta não chega e corrige depois. Desenha num canvas 2D, sem motor de jogo.
- **`tools/art`** desenha magos, arenas, ícones e fontes por código. Efeitos e música são sintetizados na hora: um tema só, lento e sombrio, com tambores fundos na luta. Ouça o [menu](docs/audio/tema-menu.m4a) e a [luta](docs/audio/tema-luta.m4a).

O caminho de um comando pela rede está em [docs/architecture.md](docs/architecture.md), e o porquê das escolhas em [docs/adr](docs/adr).

| Comando | O que faz |
|---|---|
| `npm run dev` | Jogo e servidor, recarregando ao salvar |
| `npm run check` | Tipos, lint e testes |
| `npm run e2e` | Partidas inteiras com navegadores de verdade. Usa o Edge, ou o Chrome com `E2E_CHANNEL=chrome` |
| `npm run art` | Gera de novo as imagens e a fonte |
| `npm run deploy` | Publica na Cloudflare |

## Publicar na Cloudflare

O plano gratuito deve bastar para jogar com os amigos; as contas estão em [docs/adr/0001](docs/adr/0001-cloudflare-durable-objects.md).

Aqui a publicação é automática: o que entra na `main` passa pelos testes e vai ao ar. O fluxo está em [CONTRIBUTING.md](CONTRIBUTING.md#do-ramo-ao-jogo-no-ar).

Para publicar uma cópia sua, na sua conta: `npx wrangler login` e depois `npm run deploy`. O endereço aparece no fim. Para tirar do ar: `npx wrangler delete -c apps/server/wrangler.jsonc`.

## Estado e limites

- O jogo está no ar desde 28/12/2026 em https://battlemages.luciano-arendt.workers.dev. O consumo do plano gratuito com gente jogando ainda não foi medido.
- O online foi testado com navegadores no mesmo computador, inclusive contra o servidor publicado: do Brasil, a resposta levou uns 130 ms. Falta testar entre duas internets.
- O toque, a tela cheia e o jogo sem internet foram testados num celular emulado, não num aparelho de verdade. Os testes com navegador rodaram no Edge, no Windows; no Firefox, só uma conferência curta do controle simulado.
- Nenhum controle de verdade foi testado ainda. A ajuda de mira foi medida entre bots (`npx tsx tools/assist.ts`), com erros de mão supostos.
- Se o servidor reiniciar no meio da luta, os dois voltam para a sala. Na história, a sala guarda a última fogueira.
- A história em dupla online foi testada com navegadores no mesmo computador, com 70 ms de atraso simulado em cada sentido. Falta testar entre duas internets e no servidor publicado.
- Quem tem o código entra na sala. Não há contas, placar nem ranking.
- Cada endereço de internet abre até 20 salas por minuto. Isso segura abuso simples, não um ataque distribuído.

## Contribuir e licença

Veja [CONTRIBUTING.md](CONTRIBUTING.md). O mapa do código para o Claude Code está em [CLAUDE.md](CLAUDE.md).

Código, arte e som sob a licença [MIT](LICENSE). Tudo o que o jogo entrega ao navegador é feito neste repositório; as dependências são só ferramentas de desenvolvimento.
