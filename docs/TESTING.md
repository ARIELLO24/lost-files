# Testes

| Comando | O que faz |
|---|---|
| `npm run lint` | ESLint, regras estritas e isolamento do motor |
| `npm run typecheck` | TypeScript estrito |
| `npm test` | Motor, caso, saves e terminal (Vitest) |
| `npm run test:e2e` | Build de produção no Chromium (Playwright), um teste por vez |
| `npm run check` | Tudo acima |
| `npm run test:browsers` | Mesmos testes em Firefox, WebKit e iPhone emulado (cerca de 10 min) |
| `SITE_URL=https://ariello24.github.io/lost-files/ npx playwright test -g "caso completo"` | Joga o caso inteiro no site publicado |
| `SHOTS=1 npx playwright test screenshots` | Regera `docs/screenshots` e a imagem de compartilhamento `public/og.png` |

## Cobertura

- **Caso:** referências, alcance de tudo (inclusive todo item liberado por algum evento), linha do tempo do desfecho contra os registros, 200 partidas aleatórias sem bloqueio, coerência dos horários (47 e 11 minutos), manifestos inválidos.
- **Motor:** pré-condições, eventos únicos, dicas, relações, cada desfecho e o que falta para ele.
- **Saves:** ida e volta, corrupção, versão, IDs inventados, tamanho, migração em sequência, IndexedDB.
- **Navegador, 1366×768:** caso completo, os 4 desfechos, recarregar e continuar, janelas por mouse e teclado, início só com teclado, exportar e importar, save danificado, sem armazenamento, duas abas, anexos, clique do mouse, inicialização completa, curta e pulada, conclusão fechada no início, tela de falha, nenhuma requisição externa a partir do terminal e do navegador fictício.
- **Celular, 412, 375 e 320 px:** caso completo em 412; todos os aplicativos sem vazamento horizontal em 320 e 375.
- **Acessibilidade:** axe (WCAG 2.1 A/AA) nas telas principais, movimento reduzido, texto a 150%.

## Resultado registrado

23/12/2026, Windows 11, Node 22.17, `npm run check` concluído sem erros: lint e tipos limpos, 62 testes do Vitest, 31 do Playwright (o de capturas só roda sob demanda). Build: cerca de 145 KB de JS e 11 KB de CSS com gzip. Carga medida no Chromium emulando um Pixel 7 com 4G lento (150 ms, 1,6 Mbit/s) e CPU 4× mais lenta: menu em 2,1 s, 204 KB baixados.
Antes, 21/12/2026, Windows 11, Node 22.17, `npm run check` concluído sem erros: lint e tipos limpos, 55 testes do Vitest, 30 do Playwright (o de capturas só roda sob demanda). Build: 134 KB de JS e 6 KB de CSS com gzip. `npm audit`: 0 vulnerabilidades.
Outros navegadores, na mesma data: 48 de 48 em Firefox, WebKit e iPhone 14 emulado, usando builds do Playwright já instalados (firefox-1586 e webkit-2405, um pouco anteriores aos da versão 1.66).

## Não testado

- Pessoas jogando: duração, dificuldade e clareza.
- Leitores de tela reais. O axe não substitui esse teste.
- Aparelhos físicos. O WebKit do Playwright usa o motor do Safari, mas não é o Safari de um iPhone real.
- Qualidade dos sons: foram implementados, mas não ouvidos.
- Lighthouse.
