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
- **Linha do tempo:** fatos de hora certa entram sozinhos, carimbo cru recusado, cada cartão preso uma vez, enigma resolvido no último, saves com horas inventadas recusados, save antigo sem cartões aceito, linha do enigma igual à do desfecho, manifestos com hora mal corrigida ou faixa quebrada recusados; no navegador, a linha montada pela interface, com erro e foco.
- **Conclusão com provas:** resposta certa sem prova ou com prova que não sustenta fica em aberto, outras provas aceitas também resolvem, relações não são mais exigidas, só se cita o que se tem, saves com prova inventada recusados; no navegador, o caso completo citando provas e o relatório no desfecho.
- **Acontecimentos:** o tempo lá fora chega no passo certo e uma vez só, reações a relações e pistas, `acesso.log` só com o memorando, nenhuma ação dispara mais de 3 avisos em 200 partidas aleatórias, fila de avisos (simples dão lugar, os com "Abrir" esperam, fila de no máximo 3, menu limpa).
- **Cópia protegida:** modo de perguntas no Terminal, respostas sem acento, maiúsculas, pontuação nem artigo, erro sem dizer qual, contagem só depois de duas dicas, cancelar com Ctrl+C, Tab completa `desproteger`, registro trancado sem vazar conteúdo, validação de enigma do Terminal.
- **Motor:** pré-condições, eventos únicos, dicas, relações, cada desfecho e o que falta para ele.
- **Saves:** ida e volta, corrupção, versão, IDs inventados, tamanho, migração em sequência, IndexedDB.
- **Navegador, 1366×768:** caso completo, os 4 desfechos, recarregar e continuar, janelas por mouse e teclado, início só com teclado, exportar e importar, save danificado, sem armazenamento, duas abas, anexos, clique do mouse, inicialização completa, curta e pulada, conclusão fechada no início, tela de falha, nenhuma requisição externa a partir do terminal e do navegador fictício.
- **Celular, 412, 375 e 320 px:** caso completo em 412; todos os aplicativos sem vazamento horizontal em 320 e 375.
- **Acessibilidade:** axe (WCAG 2.1 A/AA) nas telas principais, movimento reduzido, texto a 150%.

## Resultado registrado

23/12/2026, depois da cópia protegida no Terminal, Windows 11, Node 22.17: `npm run check` concluído sem erros: lint e tipos limpos, 92 testes do Vitest, 33 do Playwright (o de capturas só roda sob demanda), incluindo a cópia aberta só com o teclado e o axe no Terminal em modo de perguntas. Outros navegadores, logo depois, com os builds já instalados (firefox-1586 e webkit-2405): 61 passaram e 1 foi pulado (o clique do mouse no WebKit, sem Web Audio).
23/12/2026, depois dos acontecimentos durante a partida, Windows 11, Node 22.17: `npm run check` concluído sem erros: lint e tipos limpos, 86 testes do Vitest (inclusive a fila de avisos), 32 do Playwright (o de capturas só roda sob demanda). Firefox e WebKit não rodaram nesta mudança.
23/12/2026, depois da conclusão com provas, Windows 11, Node 22.17: `npm run check` concluído sem erros: lint e tipos limpos, 77 testes do Vitest, 32 do Playwright (o de capturas só roda sob demanda). Build: cerca de 143 KB de JS e 12 KB de CSS com gzip. Firefox e WebKit não rodaram nesta mudança.
23/12/2026, depois da linha do tempo montável, Windows 11, Node 22.17: `npm run check` concluído sem erros: lint e tipos limpos, 70 testes do Vitest, 32 do Playwright (o de capturas só roda sob demanda), incluindo um axe novo na aba Linha do tempo (cartões soltos, com erro e montada). Build: cerca de 143 KB de JS e 11 KB de CSS com gzip. Outros navegadores, com os builds já instalados (`FIREFOX_PATH` e `WEBKIT_PATH` apontando para firefox-1586 e webkit-2405): 59 de 60. A falha era o teste do clique do mouse no WebKit, que também falhava na versão publicada antes desta mudança. Causa: o WebKit do Playwright para Windows não tem Web Audio (`AudioContext` e `AudioBufferSourceNode` não existem), então não há som para contar. O jogo segue sem som nesse caso, como mostram os outros testes no WebKit. Agora o teste é pulado em navegador sem Web Audio; passa no Chromium e no Firefox. O som no Safari de verdade continua não testado.
23/12/2026, Windows 11, Node 22.17, `npm run check` concluído sem erros: lint e tipos limpos, 62 testes do Vitest, 31 do Playwright (o de capturas só roda sob demanda). Build: cerca de 145 KB de JS e 11 KB de CSS com gzip. Carga medida no Chromium emulando um Pixel 7 com 4G lento (150 ms, 1,6 Mbit/s) e CPU 4× mais lenta: menu em 2,1 s, 204 KB baixados.
Antes, 21/12/2026, Windows 11, Node 22.17, `npm run check` concluído sem erros: lint e tipos limpos, 55 testes do Vitest, 30 do Playwright (o de capturas só roda sob demanda). Build: 134 KB de JS e 6 KB de CSS com gzip. `npm audit`: 0 vulnerabilidades.
Outros navegadores, na mesma data: 48 de 48 em Firefox, WebKit e iPhone 14 emulado, usando builds do Playwright já instalados (firefox-1586 e webkit-2405, um pouco anteriores aos da versão 1.66).

## Não testado

- Pessoas jogando: duração, dificuldade e clareza.
- Leitores de tela reais. O axe não substitui esse teste.
- Aparelhos físicos. O WebKit do Playwright usa o motor do Safari, mas não é o Safari de um iPhone real.
- Qualidade dos sons: foram implementados, mas não ouvidos.
- Lighthouse.
