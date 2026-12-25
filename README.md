# BattleMages

Duelo de magos 1v1, online, no navegador. É a terceira vida do jogo: nasceu num trabalho do ensino médio, voltou na faculdade e agora foi refeito do zero.

![Menu](docs/capturas/menu.png)

## Jogar neste computador

Precisa do [Node](https://nodejs.org) 22 ou mais novo.

```
npm install && npm run dev
```

O jogo abre em http://localhost:5173. No PowerShell antigo do Windows, que não aceita `&&`, rode os dois comandos separados.

Para testar o online sozinho, clique em **Criar sala** e abra o link numa janela anônima.

## Controles

| | Mouse e teclado | Só teclado | Jogador 2, no mesmo teclado |
|---|---|---|---|
| Andar | WASD | WASD ou setas | Setas |
| Atacar | Clique | F | K |
| Habilidade 1 | Q | G | J |
| Habilidade 2 | E | H | L |
| Mobilidade | Espaço | Espaço | M |
| Suprema | R | T | I |

`N` liga e desliga o som, `Esc` abre o menu. No celular, deitado, aparecem direcionais na tela.

## O que tem

- **Seis magos**, cada um com ataque básico, três habilidades e uma suprema: Necromante, Roberson, Ignara, Nívea, Voltaire e Crona.
- **Quatro arenas**, cada uma com seu perigo:
  - Floresta: cogumelos.
  - Cripta: altares e espinhos ritmados.
  - Vulcão: maré de lava e pedras que caem.
  - Ruínas de Gelo: chão que escorrega e espelhos que devolvem magias.
- **Coisas para usar**: barris explodem, cristais devolvem mana, arbustos escondem, portais ligam os lados e runas dão poder.
- **Modos**: sala por código ou link, partida rápida, treino contra bot e dois no mesmo teclado.
- Melhor de três. Se a internet de alguém cair, a luta espera até 25 segundos.

## Publicar na Cloudflare

O plano gratuito basta para jogar com os amigos; as contas estão em [docs/adr/0001](docs/adr/0001-cloudflare-durable-objects.md). Quando quiser colocar no ar:

1. Crie uma conta gratuita em cloudflare.com.
2. Entre com ela neste computador: `npx wrangler login`.
3. Publique: `npm run deploy`.

O comando mostra o endereço do jogo no fim. Para tirar do ar: `npx wrangler delete -c apps/server/wrangler.jsonc`.

Isso ainda não foi testado: até agora o jogo só rodou localmente.

## Mexer no jogo

`npm run check` confere tipos, lint e testes. `npm run e2e` joga partidas inteiras com navegadores de verdade; usa o Edge, ou o Chrome com `E2E_CHANNEL=chrome`.

O mapa do código está em [CLAUDE.md](CLAUDE.md) e o funcionamento em [docs/architecture.md](docs/architecture.md). No Claude Code, peça "adicione um mago" ou "adicione um mapa".
