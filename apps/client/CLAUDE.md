# client

- A arena é desenhada num canvas pequeno, ampliado por número inteiro. Desenhe em coordenadas inteiras do mundo.
- `scene.ts` recebe um `RenderState` pronto e não sabe se a partida é local ou online. Diferença entre as duas fica nas sessões.
- `scene.render` roda a cada quadro: não crie canvas nem gradiente ali dentro.
- Efeito visual nasce de um `SimEvent` (`event-fx.ts`), não de comparar estados.
- A fonte do jogo tem 10 unidades por pixel: use só tamanhos múltiplos de 10px. Caractere novo entra em `tools/art/glyphs.ts`.
- Com `?debug`, `bm.inspect()` no console mostra o estado que está na tela. Os testes de ponta a ponta usam isso e os `data-testid`.
