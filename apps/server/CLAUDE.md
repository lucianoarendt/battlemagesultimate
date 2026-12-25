# server

- Regra nova vai em `room.ts` com teste em `test/room.test.ts`. `room-object.ts` só liga a sala ao Cloudflare.
- `setInterval` impede a hibernação e gasta cota: só existe durante a luta com alguém conectado.
- A luta vive na memória. `RoomRecord` é o que sobrevive à hibernação e a um reinício; se o servidor reinicia no meio da luta, os dois voltam para a sala.
- Toda mensagem passa por `parseClientMessage`. Mensagem inválida é ignorada, sem resposta.
- Na luta, 5 s sem mensagem contam como queda, porque rede que some não fecha a conexão. O cliente fala ao menos 1 vez por segundo.
