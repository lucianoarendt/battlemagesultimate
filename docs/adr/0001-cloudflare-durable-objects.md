# 1. Cloudflare Workers com um Durable Object por sala

**Situação:** aceita em 25/12/2026.

## Contexto

O jogo precisa de um servidor que mande na partida e que caiba num plano gratuito.

- No Render gratuito, o serviço dorme depois de 15 minutos sem uso, e quem chega espera ele acordar.
- Na Vercel, duas pessoas da mesma sala podem cair em instâncias diferentes, e a sala deixa de ter um dono só.

## Decisão

Cada sala é um Durable Object, endereçado pelo código. A Cloudflare garante uma única instância por código. O mesmo Worker entrega os arquivos do jogo. Localmente, `wrangler dev` roda tudo sem conta.

## Contas do plano gratuito

Limites conferidos na documentação da Cloudflare em 25/12/2026. Confira de novo antes de publicar.

| Limite por dia | Consumo | Dá para |
|---|---|---|
| 13.000 GB-s | uma sala em luta ocupa 128 MB, ou seja, 0,125 GB-s por segundo | cerca de 28 h de luta, somando todas as salas |
| 100.000 requisições | mensagens recebidas contam 20 por 1; as enviadas não contam | cerca de 14 h de luta, **estimando** 20 mensagens por segundo de cada jogador |

Na estimativa, o limite que chega primeiro é o de requisições. Passou do limite, as chamadas falham até 00:00 UTC. Não há cobrança.

CPU: um tick custa em média 0,006 a 0,008 ms na máquina de desenvolvimento (`npm run bench`). O limite de 10 ms do plano gratuito é por requisição HTTP. A página de Durable Objects fala em 30 s, renovados a cada mensagem recebida, sem deixar claro se vale no gratuito. Falta medir em produção.

## Consequências

- Entradas só são enviadas quando mudam, mais um batimento.
- O relógio só roda durante a luta. Na sala de espera e na fila, o objeto hiberna.
- O armazenamento usa classes SQLite, as únicas do plano gratuito.
- `room.ts` não conhece a Cloudflare: trocar de hospedagem é reescrever `room-object.ts`, `queue-object.ts` e `index.ts`.
- Cada endereço abre no máximo 20 salas ou buscas e 60 conexões por minuto (`guard.ts`). O limitador da Cloudflare conta por região e é aproximado: segura abuso simples, não um ataque distribuído, que ainda pode gastar a cota do dia.
