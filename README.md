# Lost Files: Última Conexão

Jogo de investigação digital para navegador, em português brasileiro. Você recebe acesso remoto ao computador de uma pesquisadora que parou de responder e precisa explicar o que aconteceu lendo arquivos, e-mails, mensagens e registros.

Sem conta, sem servidor, sem coleta de dados. O progresso fica salvo no próprio navegador.

![Menu inicial](docs/screenshots/menu.png)
![Área de trabalho do jogo](docs/screenshots/desktop.png)

**[Jogar agora](https://ariello24.github.io/lost-files/)**

## Rodar

Requer Node 22.12 ou mais novo.

```bash
npm install
npm run dev        # desenvolvimento
npm run build      # gera dist/
npm run preview    # serve dist/ localmente
```

## Verificar

```bash
npm run check      # lint, tipos, testes, build e navegador, em sequência
```

Os testes de navegador precisam do Chromium do Playwright: `npx playwright install chromium`. Detalhes em [docs/TESTING.md](docs/TESTING.md).

## Publicar

`dist/` é um site estático com caminhos relativos e sem rotas: funciona em Cloudflare Pages, Netlify, Vercel, GitHub Pages ou qualquer hospedagem de arquivos, inclusive em subpasta. Comando de build: `npm run build`. Pasta: `dist`. Use HTTPS.

A versão no ar fica na branch `gh-pages`. Para atualizar: `npm run deploy`, que roda todas as verificações antes de publicar.

## Como é feito

O caso é um arquivo JSON validado. Um motor de funções puras aplica ações e devolve novo estado e eventos; a interface só mostra e envia ações.

```mermaid
flowchart LR
  J[case.json] -->|Zod + validação de referências e alcance| M[Motor puro]
  U[Interface React] -->|ação tipada| M
  M -->|novo estado + resultados| S[Zustand]
  S --> U
  S -->|save validado| D[(IndexedDB)]
```

- [Estudo de caso](docs/CASE-STUDY.md)
- [Arquitetura e decisões](docs/ARCHITECTURE.md)
- [Formato dos casos](docs/CASE-FORMAT.md)
- [Design do jogo (contém a solução)](docs/GAME-DESIGN.md)
- [Testes e resultados](docs/TESTING.md)
- [Roteiro de playtest (contém spoilers)](docs/PLAYTEST.md)
- [Andamento](docs/PROGRESS.md)

## Créditos

História, ilustrações SVG, ícones e sons sintetizados foram criados para este projeto. As fotos do caso e as de perfil são renders 3D feitos no Blender por scripts próprios (`scripts/art/fotos/`), e as paisagens da área de trabalho são calculadas (`scripts/art/landscape.mjs`); nenhuma imagem, modelo ou textura vem de terceiros (a letra do caderno de campo usa a fonte Segoe Print do Windows, rasterizada na foto). Fontes [IBM Plex Sans e IBM Plex Mono](https://github.com/IBM/plex), licença SIL OFL 1.1. Pessoas, lugares, contas e sites são fictícios.

**Uso de IA:** roteiro, código, arte e testes foram produzidos com Claude Code a partir de um documento de requisitos (`CLAUDE.md`). A pessoa responsável pelo projeto aprovou escopo, história, estilo visual e tecnologias antes da implementação.
