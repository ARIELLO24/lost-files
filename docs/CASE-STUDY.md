# Estudo de caso: Lost Files

**Jogo de investigação digital para navegador** · 2026 · Projeto pessoal, desenvolvido com assistência de IA

[Jogar](https://ariello24.github.io/lost-files/) · [Código](https://github.com/ARIELLO24/lost-files)

React, TypeScript, Vite, Zustand, Zod, IndexedDB, Vitest e Playwright

![Área de trabalho do jogo, com a janela de mensagens aberta](screenshots/desktop.png)

## Resumo

Uma pesquisadora para de responder, e você recebe acesso ao computador dela. O jogo inteiro acontece nessa área de trabalho fictícia, inspirada nos sistemas dos anos 2000: arquivos, e-mails, mensagens, páginas e registros que nem sempre concordam entre si.

São 47 itens para explorar, 27 pistas, 6 enigmas e 4 desfechos. Funciona no computador e no celular, sem conta, servidor ou coleta de dados.

## O desafio

Num jogo de investigação, um erro de lógica estraga a história: uma pista impossível de alcançar trava a partida, e um horário errado faz a solução deixar de ser justa. O projeto precisava resolver três coisas:

1. garantir que o caso sempre possa ser concluído, em qualquer ordem de jogo;
2. permitir mudanças na história sem mexer na interface;
3. guardar o progresso com segurança, só no navegador.

## Como trabalhei

Parti de um documento de requisitos, o [`CLAUDE.md`](../CLAUDE.md), com escopo, arquitetura, regras de segurança e critérios de aceite. Uma das regras: nada seria implementado antes de um plano aprovado.

O **Claude Code** escreveu o código, o roteiro, as ilustrações, os testes e a documentação, inclusive a base deste texto. O meu papel foi dirigir o projeto:

- aprovei o plano, com história, estilo visual, tecnologias e limites do MVP;
- pedi mais pistas e um novo enigma depois da primeira versão;
- escolhi quais melhorias entrariam antes dos testes com pessoas;
- autorizei cada commit e cada publicação.

## Decisões técnicas

### A história é dado, não código

O caso é um arquivo JSON. Um motor de funções puras recebe uma ação, confere as regras e devolve o novo estado; o React só mostra o resultado. Na ampliação do caso, as novas pistas, relações e o novo enigma entraram pelo JSON, sem mudanças no motor nem na interface.

### O jogo verifica a si mesmo

As condições do caso não aceitam negação: o que foi liberado nunca volta a fechar. Com essa restrição, explorar o caso inteiro uma vez basta para provar que nenhuma ordem de jogo trava. A verificação roda sempre que o jogo abre e recusa referências quebradas e finais inalcançáveis. Os testes conferem até se os horários da história fecham.

**O custo:** não dá para criar uma escolha que feche outro caminho. Para um jogo de dedução, a garantia valeu mais.

### Falhas previstas

Save danificado, navegador que não permite salvar jogo aberto em duas abas e erro no próprio caso têm aviso claro e uma saída. Um save importado passa por limite de tamanho e validação completa antes de substituir o atual.

## O que os testes encontraram

A primeira versão funcional ainda tinha problemas que só apareceram ao testar e olhar as telas:

| Problema | Como apareceu | Correção |
|---|---|---|
| Botão com texto claro sobre fundo claro | Teste automático de contraste | Cor definida no próprio botão |
| Configurações vazando em telas de 320 px | Teste em celular emulado | Layout que se adapta à janela |
| Área de trabalho rolando por baixo das janelas | Revisão das capturas de tela | Corte da área e teste de regressão |
| Avisos cobrindo botões no celular | Capturas de tela e, depois, teste no WebKit | Faixa própria para os avisos, com teste |

Hoje são 55 testes de regras e 26 no navegador, incluindo o caso completo no computador e no celular. A mesma bateria passa em Firefox e WebKit, o motor do Safari. As telas principais passam na verificação automática de acessibilidade (axe, WCAG 2.1 A/AA).

## Limites atuais

- Ainda **não houve teste com jogadores**. A duração de 20 a 40 minutos é uma meta, não uma medida. O [roteiro](PLAYTEST.md) está pronto (contém spoilers).
- O celular foi emulado. Faltam aparelhos físicos, o Safari real e leitores de tela.
- Por ser um site estático, a solução pode ser lida no código.

## Próximos passos

Testar com 3 a 5 pessoas, ajustar dificuldade e duração e registrar aqui o que mudou. Depois, um segundo caso, para comprovar que o motor serve a outras histórias.

---

## Versões curtas

**Cartão do portfólio**

> **Lost Files.** Jogo de investigação para navegador em que você explora o computador de uma pesquisadora desaparecida. História em dados validados, motor independente da interface e 81 testes automatizados. Dirigido por mim e implementado com Claude Code. React, TypeScript, Zod e Playwright.

**Publicação no LinkedIn**

> Publiquei o Lost Files, um jogo de investigação que roda no navegador: você explora o computador de uma pesquisadora que parou de responder e precisa explicar o que aconteceu.
>
> O que mais me interessou foi a parte invisível. A história é um arquivo de dados, e o próprio jogo verifica, ao abrir, se todas as pistas e todos os finais podem ser alcançados.
>
> Dirigi o projeto e usei o Claude Code na implementação: parti de um documento de requisitos, aprovei o plano e decidi o que entrava em cada versão. O estudo de caso conta as decisões, os problemas encontrados e o que ainda falta testar.
>
> Dá para jogar de graça, sem cadastro. Se jogar, me conte onde travou, sem contar o final!
>
> https://ariello24.github.io/lost-files/
