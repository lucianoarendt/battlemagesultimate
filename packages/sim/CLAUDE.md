# sim

- 30 ticks por segundo. Conteúdo fala em segundos; o estado, em ticks (`secs()` converte).
- O estado guarda só o id de cada efeito (`z.s`, `p.s`). A definição vem de `content/registry.ts`, que se preenche sozinho a partir dos magos, mapas e `world.ts`. Ids são únicos no jogo todo.
- Ângulo de mira é inteiro de 0 a 1023 (`radToAim`); posições são arredondadas a 2 casas em cada tick. É o que mantém cliente e servidor iguais: não guarde número sem arredondar.
- Sorteio só com `rand(state)`, que avança o rng dentro do estado.
- O cliente roda `step` várias vezes sobre cópias do estado: não guarde nada fora dele.
- Nos testes, `fight()` já pula a contagem e põe os dois em y=278, uma faixa sem obstáculos da Floresta.
