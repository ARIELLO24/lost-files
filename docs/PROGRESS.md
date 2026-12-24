# Andamento

Última atualização: 23/12/2026

## Feito

- [x] Fase 1: fundação, tokens visuais, área de trabalho e janelas
- [x] Fase 2: enigma completo, do arquivo ao save
- [x] Fase 3: caso completo, 7 aplicativos, 6 enigmas, 6 relações, 4 desfechos
- [x] Fase 4: sons, celular, acessibilidade, ajustes visuais
- [x] Fase 5: testes, build, documentação e capturas

- [x] Ampliação do caso: +5 pistas, +2 relações, +1 enigma ("A caminhada"), Lívia como contato
- [x] Preparo para o playtest: conclusão liberada após dois enigmas, contagem de acertos só após a segunda dica, aviso sobre relações, anexos no correio, proteção contra duas abas, imagem de compartilhamento

- [x] Tela de falha no lugar da tela vazia
- [x] Firefox, WebKit e iPhone emulado: avisos em faixa própria no celular, sem zoom involuntário em campos
- [x] Estudo de caso para o portfólio (`CASE-STUDY.md`)
- [x] Clique do mouse: som ao apertar e ao soltar, no volume de "Efeitos"; toque e teclado não tocam
- [x] Inicialização: máquina ligando, entrada na conta e preparo da área de trabalho (cerca de 7 s em caso novo, 4 s ao continuar), sempre com opção de pular
- [x] Visual no estilo do Windows 10 e história movida para agosto de 2025 (pedido do responsável em 21/12/2026). Antes passou por uma versão ilustrada e por uma no estilo do Windows XP
- [x] Fotos do caso (relógio, gato, posto, caderno de campo, mapa dos postos, antena nova e vista da janela) feitas como renders 3D no Blender. O mapa é a impressão de `scripts/art/fotos/mapa-impresso.svg` numa folha presa com tachinhas no quadro de cortiça, fotografada de frente e com o norte para cima para as direções continuarem certas. No caderno, a letra vem de `scripts/art/fotos/caderno-tinta.svg` (fonte Segoe Print), aplicada como tinta no papel modelado para continuar legível
- [x] Foto de perfil para cada personagem (Mensagens, Explorador, Correio, Navegador, Painel, Terminal, Configurações, avisos, entrada no computador e menu Órbita). São fotos de coisas, como muita gente usa: o gato de Helena, o microfone do rádio de Marta, o capacete de Davi, o mar de Lívia e o anemômetro da estação no perfil de Otávio (antes um desenho, agora render como os outros). No Correio, remetentes sem foto (boletim, coral, papelaria, Anselmo) aparecem com as iniciais num círculo
- [x] Navegador com cara de navegador de verdade: aba com o título e o ícone do site, botões de voltar, avançar, recarregar e página inicial, barra de endereço com estrela nos favoritos, barra de favoritos com ícones, barra de carregamento curta (some com movimento reduzido), endereço do link no canto ao passar o mouse e cada site com cabeçalho e rodapé próprios (campo `site` das páginas). O histórico também abre digitando rede://historico
- [x] Terminal com cara de console: prompt `helena@estacao:~$` colorido na mesma linha da saída, abertura do Órbita Shell, erros em vermelho e pistas marcadas em verde, Tab completa comandos e nomes de registros (só com algo escrito, para não prender o foco), Ctrl+L limpa, Ctrl+C cancela a linha e clicar na tela leva o cursor ao comando
- [x] Correio com cara de programa de e-mail: pesquisa, contagem de não lidos por pasta, linhas com remetente, dia da semana, clipe de anexo, assunto e prévia; leitura com endereços fictícios (@serra.rede), data por extenso, ações de responder e encaminhar desativadas (acesso remoto somente leitura) e anexos em cartões
- [x] Mensagens com cara de app de conversa: lista com a última mensagem, hora e contagem de não lidas; separador do dia, balões agrupados por remetente com a foto ao lado do último, hora dentro do balão, dois tiques de lida nas suas mensagens e campo de escrever desativado (acesso remoto somente leitura)
- [x] Explorador com cara de Windows: barra com voltar, avançar, subir, endereço e pesquisa; árvore de pastas aninhadas com contagem; sem arquivo aberto, lista de detalhes com nome, data, tipo e tamanho (o tipo some em janela estreita); cabeçalho do arquivo com tipo e tamanho; barra de status com a contagem de itens
- [x] Configurações com cara de Windows: barra lateral de categorias (em janela estreita e no celular, os blocos do Início viram o menu e cada página ganha "‹ Configurações" para voltar; a janela abre com 760 px), Início com a conta e blocos de categoria, Facilidade de acesso com texto de exemplo e chave liga/desliga, Teclado em tabela de atalhos e Sobre com os dados do computador. No menu inicial do jogo continua uma página só. Corrigido: a barra de ações do Correio reaproveitava a classe dos botões das Configurações e os deixava cinza e sem borda

- [x] Rodada de melhorias de 23/12/2026:
  - Fotos: perfil de Otávio renderizado (anemômetro contra o céu) e duas fotos sem pista na pasta Fotos (`antena_nova.jpg`, a antena na neblina com araucárias, e `vista_da_janela.jpg`, a caneca no peitoril e a serra lá fora)
  - Ícones: Lixeira e Downloads ganharam ícone próprio; a engrenagem das Configurações e a moldura do Terminal ficaram mais claras, para aparecer na barra escura
  - Painel: linha com quantas relações ainda dá para descobrir com as pistas guardadas (sem dizer quais) e selo “ligada” nas pistas que já fazem parte de uma relação
  - Desfecho: tempo de jogo (só conta com a página à vista; saves antigos começam do zero), e no caso resolvido a linha do tempo real, hora a hora, e as pistas que passaram despercebidas
  - Primeiros passos nas notas da área de trabalho: quatro passos que se marcam sozinhos e somem depois do primeiro enigma (só no computador; no celular as notas não aparecem)
  - Explorador: pastas Downloads (receita do bolo de fubá, guia de aves) e Lixeira (anotação da antena velha, lista de compras), sem pistas
  - Revisão do caso: horários, dias da semana, minutos e relatos conferidos; corrigido o assunto do e-mail de Anselmo (“o leite de quinta”, enviado numa quarta, virou “o leite de hoje”)
  - Validação: recusa item que nenhum evento libera e linha do tempo fora do desfecho resolvido; testes novos conferem a linha do tempo contra a portaria e os carimbos com 47 minutos de diferença
  - Desempenho: medido sem mudanças grandes (menu em 2,1 s num celular emulado com 4G lento e CPU 4× mais lenta, 204 KB); miniaturas do Painel carregam sob demanda

- [x] Linha do tempo montável (23/12/2026, antes do playtest, a pedido do responsável):
  - "A última noite" deixou de ser uma lista para ordenar e virou uma linha do tempo, na aba própria "Linha do tempo" do Painel (no celular, "Linha")
  - Registros de hora certa entram sozinhos; os três carimbados pelo computador (última nota, despedida e tentativa de apagar o sinal) ficam soltos até o jogador digitar a hora real. Resposta digitada, sem opções; aceita 20:15, 20h15 ou 2015
  - Faixa "Otávio na estação" ao lado da linha; a curva do Mirante entra depois de "A caminhada"
  - O enigma agora também pede o registro do receptor (fonte da tentativa de apagar o sinal)
  - Motor: regra `timeline`, ação `place`, campo `placed` no save (saves anteriores continuam válidos; quem resolveu a versão antiga vê a linha completa)
  - Sem arrastar com o mouse, por decisão do responsável; fica como possível extra

- [x] Conclusão com provas (23/12/2026, a pedido do responsável):
  - Cada resposta da Conclusão ganhou o campo "Prova", com as pistas guardadas e as relações descobertas
  - O caso resolvido pede as quatro respostas certas, cada uma com uma prova aceita (lista em `GAME-DESIGN.md`), mais os três enigmas finais. As três relações deixaram de ser obrigatórias
  - Todo desfecho mostra "Seu relatório", com as respostas e as provas citadas, sem marcar acertos
  - Motor: condição `proof` (só em desfechos), ação `cite`, campo `cited` no save (saves anteriores continuam válidos)

- [x] Acontecimentos durante a partida (23/12/2026, a pedido do responsável):
  - Reações a descobertas: Lívia (despedida falsa), Marta (chuva escondida), Davi (relação opcional sobre ele)
  - Otávio sobe o tom: pede discrição ao ver a correspondência aberta e tenta encerrar a sessão quando o memorando aparece; `acesso.log` mostra o pedido negado
  - Tempo lá fora: Marta conta a garoa e a nuvem descendo, por progresso (condição nova `progress`), sem prazo real
  - Avisos: no máximo três na tela; os com "Abrir" esperam a vez (até três na fila), os simples dão lugar ao mais novo
  - Nenhum acontecimento novo é pista; provas e desfechos não mudaram

- [x] Enigma do Terminal, "A cópia protegida" (23/12/2026, opcional por decisão do responsável):
  - `desproteger copia_protegida` faz três perguntas de Helena (Barômetro, Davi, bolo de fubá); abre depois de marcar o receptor.log
  - A cópia traz a única fala direta de Helena e vira a pista "Cópia protegida de Helena", aceita como prova do motivo; Marta responde
  - Motor: campo de resposta digitada (`text`) e enigma com `terminal`; Painel mostra o comando, o atalho e as dicas
  - Avisos: um aviso simples fica ao menos 2 s antes de dar lugar a outro; com a tela cheia de mensagens, ele aparece e a mensagem mais antiga volta para a fila
  - Agora são 28 pistas e 7 enigmas; o desfecho resolvido continua pedindo os mesmos
- [x] Minuto a minuto no desfecho (24/12/2026, fechado por padrão por decisão do responsável):
  - Bloco "Sua partida, minuto a minuto": minuto de cada enigma resolvido, com erros e dicas; enigmas tentados e ainda abertos; minuto de cada relatório
  - Motor: o save ganha `solvedAt`, `misses` e `endedAt`, todos com padrão vazio; uma resposta ou hora errada agora conta um erro
  - Só nomes de enigmas, sem respostas; nada sai do navegador. O `PLAYTEST.md` pede a captura com o bloco aberto

## Pendente

- [ ] Playtest com 3 a 5 pessoas (roteiro em `PLAYTEST.md`). Pronto para começar: em 23/12/2026 o roteiro foi atualizado com a rodada de melhorias, e o site publicado, igual ao último commit, passou nos 31 testes do navegador (1 ignorado: capturas)
- [ ] Ouvir e ajustar os sons, inclusive os da inicialização
- [ ] Testar em celular físico, Safari real (inclusive os sons: o WebKit do Playwright para Windows não tem Web Audio) e leitor de tela
- [x] Commit inicial
- [x] Publicação no GitHub Pages: https://ariello24.github.io/lost-files/

## Bloqueios

Nenhum.

## Depois do MVP

Editor de casos, outros idiomas, sincronização de saves. Nada disso foi iniciado.
