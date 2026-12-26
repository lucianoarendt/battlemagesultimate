---
name: adicionar-mapa
description: Passo a passo para criar uma arena nova no BattleMages, com grade, mecânica própria, desenho do chão e objetos, luz e testes. Use quando pedirem mapa, arena, fase ou cenário novo.
---

# Adicionar um mapa

1. **Grade.** Crie `packages/sim/src/content/maps/<id>.ts` a partir de `gelo.ts` e registre em `maps/index.ts`. A legenda está em `content/legend.ts`.
   - Escreva só a metade de cima: `rotate180` faz a outra, igual para os dois lados.
   - Borda toda de `#`, um `@`, portais em par. `loadMap` falha com mensagem clara se algo estiver errado.
   - Deixe livre o entorno do nascimento e pelo menos dois caminhos entre os lados.
2. **Mecânica própria.** Todo mapa tem uma. Reaproveite `Mechanic` em `content/types.ts` ou crie um tipo em `engine/world.ts`. Perigo com hora marcada sempre avisa antes (`warn`).
3. **Testes.** Em `packages/sim/test/world.test.ts`, prove a mecânica e cada objeto novo.
4. **Desenho.**
   - Chão: rampa em `FLOOR`, em `tools/art/ground.ts`.
   - Objetos: `border_<id>`, `tall_<id>`, `low_<id>` e `bush_<id>`, em `tools/art/props.ts`, e enfeites em `decor`.
   - Obstáculo precisa ser mais claro ou mais escuro que o chão, para se ver onde bate.
5. **Clima.** Luz, bordas e partículas em `MAP_LOOKS`, em `apps/client/src/render/looks.ts`. A música é o número `music` do mapa: a posição do arranjo em `ARRANGEMENTS`, em `apps/client/src/audio/score.ts`. Meça com `npx tsx tools/listen.ts <pasta>`.
6. **Gere e olhe.** `npm run art`, acrescente o mapa em `tools/shots.ts` e abra as capturas.
7. Suba `PROTOCOL_VERSION` e rode `npm run check`.
