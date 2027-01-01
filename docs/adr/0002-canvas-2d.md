# 2. Canvas 2D em vez de PixiJS

**Situação:** aceita em 25/12/2026.

## Contexto

A cena tem dois magos, algumas dezenas de objetos e umas centenas de partículas, em pixel art.

## Decisão

Canvas 2D puro. A cena é desenhada numa tela pequena, na resolução do pixel art, e ampliada pelo navegador, por CSS, de preferência por um número inteiro. Ampliar com um segundo desenho em tela cheia era o que mais custava por quadro. A luz é uma segunda tela, com metade da resolução, multiplicada por cima.

## Consequências

- Nenhuma dependência em tempo de execução: o jogo inteiro tem cerca de 42 kB de JavaScript comprimido.
- Todo pixel tem o mesmo tamanho, inclusive em sprites girados e partículas.
- Efeitos por shader (distorção, brilho em tela cheia) ficam de fora. Se um dia fizerem falta, a troca se concentra em `apps/client/src/render`.
