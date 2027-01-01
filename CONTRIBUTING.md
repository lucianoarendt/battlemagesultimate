# Como contribuir

1. Faça um fork e crie um ramo a partir de `develop`, com nome `feat/o-que-muda` para novidade ou `fix/o-que-conserta` para correção.
2. `npm install` e `npm run dev`. Se as portas 5173 ou 8787 estiverem ocupadas, troque com `BM_PORT` e `BM_API_PORT`.
3. Antes do commit, rode `npm run check`. Se mexeu em sala, rede ou telas, rode também `npm run e2e`.
4. Abra um pull request para a `develop` dizendo o que mudou para quem joga. Mudou o visual? Mande uma captura.

Interface, documentação e commits em português; identificadores do código em inglês.

## Do ramo ao jogo no ar

- `develop` recebe todas as mudanças, sempre por pull request com a checagem `check` verde.
- Para jogar um pull request antes de juntar, ponha nele a etiqueta `testar`: uma cópia vai para `battlemages-teste`, separada do jogo no ar, e se atualiza a cada envio (`.github/workflows/teste.yml`). Tirar a etiqueta ou fechar o pull request tira o endereço do ar. É um endereço só, então use em um pull request por vez.
- `main` é o que está publicado. Ela só recebe pull request vindo da `develop`, com merge commit (não squash), para as duas não se separarem.
- Cada entrada na `main` roda os testes e publica na Cloudflare, cliente e servidor juntos (`.github/workflows/deploy.yml`). Publicar no meio de uma luta devolve os dois jogadores para a sala.
- Para voltar atrás, reverta o pull request na `develop` e leve à `main`. Com pressa: `npx wrangler rollback -c apps/server/wrangler.jsonc`.
- O workflow usa dois segredos do repositório: `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_API_TOKEN` (modelo "Edit Cloudflare Workers").

## Antes de mexer

- As regras que não podem quebrar estão em [CLAUDE.md](CLAUDE.md#invariantes). As duas mais importantes: a simulação é determinística, e quem manda na partida é o servidor.
- PNG, fonte e `atlas.json` são gerados. Edite `tools/art` e rode `npm run art`.
- Mago novo: siga [este roteiro](.claude/skills/adicionar-mago/SKILL.md). Mapa novo: [este](.claude/skills/adicionar-mapa/SKILL.md). Eles servem para gente e para o Claude Code.
- Não inclua arte, som ou fonte de terceiros. Tudo no jogo nasce do código deste repositório.

## Falha de segurança

Não abra uma issue pública. Fale comigo pelo [perfil no GitHub](https://github.com/lucianoarendt).
