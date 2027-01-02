# BattleMages

Duelo 1v1 de magos, online, no navegador. Interface, docs e commits em português; identificadores no código em inglês.

## Comandos
- `npm run dev`: servidor (8787) e cliente (5173) juntos. `BM_NO_OPEN=1` não abre o navegador.
- `npm run check`: tipos, lint e testes, uns 10 s. Rode antes de cada commit.
- `npm run e2e`: navegadores de verdade em partidas inteiras, uns 2 min. Rode ao mexer em sala, rede ou telas. Um só: `npx playwright test -g "revanche"`.
- `npm run art`: regenera sprites, chão, fonte e ícones. Rode depois de mexer em `tools/art` ou na grade de um mapa.
- `npx tsx tools/gif.ts`: regrava a luta animada do README. `?demo` no endereço mostra dois bots lutando.
- `npx tsx tools/art/turns.ts <arquivo.png> [magos] [resolução] [ampliação] [anim:quadro]`: os magos nas oito direções.
- `npx tsx tools/entrances.ts`: regrava os GIFs das entradas em `docs/capturas/entradas` (com o dev de pé).
- `npx tsx tools/ults.ts [pasta] [magos]`: regrava os GIFs das supremas em `docs/capturas/supremas`. Com `FOLHA=1`, uma folha de quadros por mago e arena, para conferir. `GOLPE=1` grava a habilidade 1 (0 a 3) em vez da suprema; `RIVAL=1`, a tela do rival.
- `npx tsx tools/listen.ts <pasta>`: confere a música com a partitura, mede e grava WAV e espectrograma.
- `npx tsx tools/shots.ts <pasta>`: capturas de menu, seleção, animações, celular e arenas (com o dev de pé). Mudou visual? Olhe as imagens.
- `npx tsx tools/shots-celular.ts <pasta> [largura] [altura]`: as telas no celular, de toque e deitado (com o dev de pé).
- `npx tsx tools/shots-pads.ts <pasta>`: capturas das telas de controle, com aparelhos simulados (`e2e/fake-pads.ts`).
- `npx tsx tools/basicos.ts [lutas]`: compara os ataques básicos com mira de gente, a 150, 300 e 450 px.
- `npx tsx tools/barra.ts [partidas] [nível] [pasta do sim] [ajustes de ULT em JSON]`: mede a barra da suprema entre bots (ritmo, quem solta primeiro, viradas, vitórias).
- `npx tsx tools/suprema.ts [mago] [lutas por caso]`: dano médio de uma suprema contra quem foge dela, bots e um alvo com reflexo de gente.
- `npx tsx tools/assist.ts [partidas]`: mede entre bots se a ajuda de mira do controle dá vantagem.
- `npx tsx tools/comparar.ts <endereço antigo> <endereço novo> [pasta]`: a mesma luta nas duas versões, ponto a ponto. Rode ao otimizar o desenho sem querer mudar o visual (com um dev de cada versão de pé).
- `npx tsx tools/cenas.ts [floresta:|vulcao:|ruinas:|torre:|relogio:|parque:|gramado:]<abertura|portao|sirene|encontro|resgate|cartao|fervura|chefe|metade|oitavo|abraco|fim> <saida.png>`: folha de quadros de uma cinemática da história.
- `npx tsx tools/jogar.ts <pasta> [velocidade] [cripta|floresta|vulcao|ruinas|torre|relogio|parque|gramado]`: joga o capítulo inteiro no navegador com o piloto dos testes e fotografa cada etapa (com o dev de pé; `BM_URL` muda o endereço).

## Fluxo
Ramo próprio a partir da `develop`, com nome `feat/...` (novidade) ou `fix/...` (correção), pull request para a `develop`, checagem `check` verde. Nunca envie direto para `develop` ou `main`. A `main` só recebe a `develop`, e cada entrada nela publica o jogo: só com o aval do dono. Detalhes em `CONTRIBUTING.md`.

## Mapa
| Pasta | O que é |
|---|---|
| `packages/sim` | As regras, puras e determinísticas. `content/` são os dados de magos e mapas; `engine/` é o motor |
| `packages/protocol` | Mensagens cliente-servidor e a validação delas |
| `apps/server` | `room.ts` tem as regras da sala, sem Cloudflare; `quest.ts` é a história em dupla; `room-object.ts` é a casca do Durable Object |
| `apps/client` | `game/` sessões local e online, `net/` conexão, `input/` teclado, mouse, toque e controle, `render/` canvas, `ui/` telas em DOM, `story/` modo história (cenas, progresso), `audio/` som sintetizado |
| `tools/art` | Todo o desenho do jogo, em código |
| `e2e` | Testes com navegadores |

Para entender o fluxo de um tick online, leia `docs/architecture.md`. O porquê das escolhas está em `docs/adr`.

## Invariantes
1. A simulação só depende do estado e das entradas. Nada de relógio, `Math.random` ou import de fora (o lint barra).
2. O servidor manda. O cliente envia intenção (botões e mira), nunca posição, dano ou resultado.
3. Magos e mapas são dados. Se um mago novo pede `if (id === ...)` no motor, falta um efeito em `content/types.ts`.
4. O estado da partida é JSON puro. Mudou o formato dele ou de uma mensagem, suba `PROTOCOL_VERSION`.
5. PNG, fonte e `atlas.json` são gerados. Edite `tools/art`, nunca o arquivo final.
6. A suprema vem da barra de carga (`engine/charge.ts`), não de mana ou recarga. Todo golpe dela avisa antes, e ela não derruba sozinha quem está inteiro.
7. O servidor não conta a um jogador onde está um rival escondido (`viewFor`).

Para conteúdo novo, use as skills `adicionar-mago` e `adicionar-mapa`.
