---
name: adicionar-mago
description: Passo a passo para criar um mago jogável novo no BattleMages, com habilidades, desenho, ícones, sons, bot e testes. Use quando pedirem personagem, mago ou herói novo.
---

# Adicionar um mago

O compilador guia boa parte: `MageId` sai das chaves de `MAGES`, e as tabelas de arte e ícones exigem todas elas.

1. **Dados.** Crie `packages/sim/src/content/mages/<id>.ts` a partir de `nivea.ts` e registre em `mages/index.ts`. Exatamente 5 habilidades, nesta ordem: básico, habilidade 1, habilidade 2, mobilidade, suprema.
   - Combine os efeitos de `content/types.ts`. Ids de efeito são únicos no jogo todo.
   - Preencha `ai` em cada habilidade; é só isso que o bot precisa.
   - A suprema tem `mana: 0, cooldown: 0, windup: 1`: quem controla é a barra de carga. Comece por uma zona `scene` e dê a toda área que fere `delay` de 0,5 s ou mais. `test/ult.test.ts` cobra aviso, teto de dano e saída.
   - Se o efeito desejado não existe, crie um tipo genérico no motor, com teste. Nunca um `if` pelo id do mago.
2. **Testes.** Em `packages/sim/test/abilities.test.ts`, um teste por habilidade que prove o que a descrição promete. O teste geral de mana e recarga já cobre o mago novo.
3. **Desenho.** Crie `tools/art/mages/<id>.ts` com `(dst, dir, pose)` a partir de `amora.ts` e registre em `tools/art/mages/index.ts`. O corpo anime (rosto, olhos, cabelo, roupa, braços) vem de `tools/art/chibi.ts`; o mago põe cores, penteado, acessórios e cajado.
   - **Oito direções, sempre.** `dir` tem cinco corpos: `down`, `front` (3/4 de frente), `side` (perfil), `rear` (3/4 de costas) e `up`; o cliente espelha os outros três. Desenhe cada um de verdade: `r.turned` é rosto virado, `r.diag` são os 3/4, `r.cx` desloca fecho, cinto e broche. Não gire nem achate o de lado.
   - O cajado segue `r.ang`, `r.len` e `r.butt`, que já vêm da mira: `shaft(l, hx, hy, r.ang, cima * r.len, Math.min(r.butt, baixo), ...)`.
   - **Pés no chão.** Roupa curta mostra pés ou botas em y = 0; roupa longa arrasta em y = 0 ou, de frente, abre e mostra as botas (veja `boots` em `necromante.ts`). Bota tem bico, sola e cano, não é um toco redondo. Nada termina no ar.
   - Confira com `npx tsx tools/art/turns.ts <arquivo.png> <id> 1 3` (tamanho de jogo) e `... <id> 3 1`. Sem nenhum indicador, dá para dizer para onde ele mira? Repita com `strafe:2`, `cast:2` e `dash:1`.
   - As mesmas funções geram a arena (1 pixel por unidade) e o retrato grande (3 por unidade). Traço fino é `l.hair`.
   - `pose.anim === 'select'` é a animação de escolha: desenhe atrás do mago um efeito só dele.
   - `pose.anim === 'enter'` é a chegada, de lado: 0 a 3 correndo, 4 freando, 5 o pouso, de frente.
   - Mago fofo usa o corpo de `parts.ts`; mago ameaçador, o corpo alto de `grim.ts` (e uma linha em `BUST_TOP`, de `ui/portrait.ts`, e em `TALL`, de `render/scene.ts`).
   - Confira com `npx tsx tools/art/preview.ts <id> <arquivo.png> 3` e com resolução 3 (`... 1 select down 3`). O cajado não pode cobrir o rosto.
4. **Ícones.** Cinco desenhos em `tools/art/icons.ts`.
5. **Entrada.** Em `apps/client/src/ui/entrance.ts`, dê a ele uma linha em `LANDING` (quando pousa) e uma cena em `SCENES`: como ele vem da borda da tela. É função do tempo, sem estado, e só desenha para um lado; o outro é espelhado. O total deve caber em 2 s. Veja com `npx tsx tools/entrances.ts`.
   O som do caminho entra em `COME` e o do pouso em `PICK`, em `apps/client/src/audio/sfx.ts`.
6. **Efeitos.** Projétil novo precisa de sprite em `tools/art/fx.ts` com o mesmo id do efeito. Cores, luz e sons entram em `apps/client/src/render/looks.ts`.
   **Suprema.** As criaturas vão em `tools/art/giants.ts` e a cena em `apps/client/src/render/ult-view.ts` (`SCENES` e `GLOOM`), sempre como função do estado. O som da conjuração entra em `CRY`, de `sfx.ts`, e a altura dos olhos no close em `EYES`, de `ui/cutin.ts`. Confira nas quatro arenas com `FOLHA=1 npx tsx tools/ults.ts <pasta> <id>`.
7. **Gere e olhe.** `npm run art`, `npm run dev`, e use as cinco habilidades no treino.
8. **Equilíbrio.** `npm run bench` mostra o desempenho do bot com cada mago. Fique entre 45% e 55%. É só um indício: bot não joga como gente.
9. Status novo pede texto em `event-fx.ts` e tom em `mage-view.ts`.
10. Atualize a lista de magos do `README.md` e regere as capturas com `tools/shots.ts`.
11. Suba `PROTOCOL_VERSION`, para clientes antigos pedirem recarga, e rode `npm run check`.
