# 3. Predição reexecutando a simulação inteira

**Situação:** aceita em 25/12/2026.

## Contexto

Com 100 ms de rede, esperar o servidor para andar deixa o jogo pesado. O comum é prever só o movimento do jogador, com uma segunda versão das regras de movimento no cliente.

## Decisão

O cliente roda o mesmo `step` do servidor sobre a partida inteira. A cada estado recebido, volta para ele e reaplica as entradas ainda não confirmadas.

## Consequências

- Não existe segunda versão das regras para sair de sincronia. Gelo, empurrão, muro e investida já são previstos.
- A simulação precisa continuar determinística e barata: cada estado recebido custa alguns `step` a mais.
- Vida e fim de rodada vêm sempre do servidor. O cliente nunca mostra uma morte que não aconteceu.
- O rival não é previsto: aparece um pouco no passado. Desviar pelo que se vê na tela é justo, mas quem tem muito atraso sente o golpe chegar cedo.
