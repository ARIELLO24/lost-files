# Design do jogo

> **Contém a solução completa do caso.**

## Ciclo

Ler → marcar pistas → relacionar pares → resolver enigmas → conclusão → desfecho → voltar, se quiser. Marcar item irrelevante não pune. Cada enigma tem três dicas, a última quase direta. A contagem de respostas certas só aparece depois da segunda dica, para não premiar tentativa e erro. A aba Conclusão abre depois de "Caderno de campo" e "O relógio que mente": cedo o bastante para errar, tarde o bastante para as opções não contarem a história.

Para quem começa, as notas da área de trabalho mostram quatro primeiros passos (ler a mensagem de Marta, marcar uma pista, relacionar duas, resolver um enigma). Eles se marcam sozinhos pelo progresso e somem depois do primeiro enigma. No Painel, uma linha diz quantas relações ainda cabem nas pistas guardadas, sem dizer quais, e cada pista que já faz parte de uma relação descoberta ganha o selo “ligada”. Downloads e Lixeira têm arquivos sem pista, para o computador parecer usado.

## Época

A história se passa de 13 a 15 de agosto de 2025. Na serra não pega celular: a estação só se comunica pelo rádio e pela rede interna, sem internet. Por isso o relógio do computador não se acerta sozinho depois da queda de luz, e Helena fala com Marta pelo rádio toda noite. 15/08/2025 é sexta-feira, e os dias da semana citados nas mensagens batem com isso.

## O que aconteceu em 14/08/2025 (hora real)

| Hora | Fato | Fonte |
|---|---|---|
| 18:32 | Davi sai com o rádio portátil, a pedido de Helena | portaria, ordem 088 |
| 18:56 | Helena salva a última nota (carimbo 19:43) | arquivo |
| 19:05 | Helena sai pela trilha | portaria |
| 19:35 | Helena passa pela curva do Mirante | guia da trilha, à noite |
| 19:42 | Barranco fecha a trilha atrás dela | diário de Marta |
| 19:58 | Otávio entra na estação | portaria |
| 20:15 | Otávio envia a falsa despedida (carimbo 21:02) | correio |
| 20:22 | Otávio tenta apagar o sinal (carimbo 21:09) | receptor |
| 20:31 | Otávio sai | portaria |
| 20:44 | Helena abre a porta do Posto Norte | telemetria |

O computador está 47 minutos adiantado desde a queda de energia de 12/08. Portaria, diário e Posto Norte usam hora certa por rádio.

**A caminhada:** o guia dá 20 + 20 + 26 minutos com sol; à noite, metade a mais: 30 + 30 + 39 = 99. Saída às 19:05, curva às 19:35, chegada às 20:44.

**Motivo:** em 2023 Otávio mandou desligar o Posto Norte, cujas leituras de chuva impediam a Estrada do Mirante. O painel solar manteve o posto vivo e a antena nova de Helena voltou a captá-lo. Além disso, ele é consultor da obra e só recebe se o relatório de sábado for assinado.

**A última noite** é uma linha do tempo montável, na aba própria do Painel. Portaria, diário do rádio e telemetria usam hora certa e entram sozinhos quando a pista é marcada. Três registros foram carimbados por este computador e chegam soltos: a última nota (19:43 → 18:56), a despedida (21:02 → 20:15) e a tentativa de apagar o sinal (21:09 → 20:22). O jogador digita a hora real de cada um; resposta digitada, sem lista de opções, para não dar para chutar. Com a linha montada, a faixa "Otávio na estação" (19:58–20:31) mostra a despedida e a tentativa de apagar caindo dentro dela, com Helena já na trilha. Resolver "A caminhada" acrescenta a curva do Mirante (19:35). Até 23/12/2026, este enigma era uma lista de 7 acontecimentos para ordenar; quem o resolveu na versão antiga vê a linha completa.

**Conclusão com provas:** cada resposta da conclusão precisa de uma prova, escolhida entre as pistas guardadas e as relações descobertas. Desde 23/12/2026 isso substitui a exigência das relações da despedida, da chuva e da trilha. Elas continuam sendo boas provas, mas nenhuma relação é obrigatória. Provas aceitas para as respostas certas:

| Pergunta | Resposta | Provas aceitas |
|---|---|---|
| Onde está Helena? | No Posto Norte | Sinal 317 decodificado, Chave 317, "Quem abriu a porta 317", "O caminho se fechou atrás dela" |
| Quem escreveu a despedida? | Otávio | Registro da portaria, Rascunhos da despedida |
| O que era o sinal? | Telemetria do Posto Norte | Sinal 317 decodificado, Varredura da antena, Mapa dos postos, "Quem abriu a porta 317" |
| Por que encerrar o assunto? | Dados de chuva | Boletim, Memorando de 2023, Contrato da obra, Ordem para apagar o sinal, "A chuva que o boletim escondeu", "O preço de uma assinatura" |

Todo desfecho mostra "Seu relatório", que repete as respostas e as provas citadas sem marcar o que está certo, para não virar tentativa e erro. O desfecho incompleto sugere conferir se cada resposta traz a prova mais direta.

## Dependências

```mermaid
flowchart TD
  R[O relógio que mente] --> N[A última noite] --> Q[Quem mentiu?]
  C[Caderno de campo] --> O[A origem do sinal]
  C --> T([telemetria 317]) --> K[A caminhada]
  K --> F
  Q --> M([rascunhos e memorando])
  Q --> F{Resolvido}
  O --> F
  P[4 respostas com prova] --> F
```

## A cópia protegida (opcional, no Terminal)

O `receptor.log` termina com "ERRO: cópia protegida por H. Prado". A cópia, `copia_protegida.log`, aparece trancada em Registros desde o início; o enigma abre quando o registro do receptor é marcado. No Terminal, `desproteger copia_protegida` faz três perguntas que só quem conhece Helena responde, e que Otávio não saberia: por isso a tentativa dele de apagar o sinal falhou.

| Pergunta | Resposta | Onde está |
|---|---|---|
| Quem prevê frente fria melhor que o boletim? | Barômetro (o gato) | Legenda de `barometro.jpg` |
| Quem levou meu bilhete para a Lívia? | Davi | Relato de Lívia |
| O que eu levo no sábado? | Bolo de fubá | Receita em Downloads e "levo o doce" do bilhete; Lívia confirma depois da despedida falsa |

Respostas digitadas, sem maiúsculas, acentos, pontuação nem artigo inicial, com variações aceitas. O erro não diz qual resposta falhou; a contagem só aparece depois da segunda dica. As respostas não vão para o save.

A cópia traz a única fala direta de Helena: Otávio mandou apagar, os números (171 mm contra 41 mm no boletim) não batem, ela vai "até onde o sinal nasce" e volta antes do almoço de sábado. Não diz onde ela está. Vira a pista "Cópia protegida de Helena", aceita como prova do motivo, e Marta responde quando ela é marcada. O enigma não é exigido para o desfecho resolvido; para torná-lo obrigatório, basta acrescentar `{ "type": "puzzle", "id": "copia" }` aos requisitos do desfecho.

## Acontecimentos durante a partida

Além da abertura e de uma resposta para cada enigma resolvido, há reações ao que o jogador descobre. Nenhuma delas é pista nem aponta o próximo passo: só comentam o que já foi descoberto.

| Quando | Quem | O quê |
|---|---|---|
| Relação "A despedida é falsa" | Lívia | "Eu sabia." O doce do bilhete é o bolo de fubá da mãe, cuja receita Helena baixou na quarta |
| Relação "A chuva que o boletim escondeu" | Marta | Com uns 160 mm, a trilha não reabre tão cedo |
| Relação opcional "Davi não tinha o que esconder" | Davi | Agradece; o rádio foi para o conserto a pedido de Helena |
| Pista "Ordem para apagar o sinal" | Otávio | Pede discrição: a correspondência da coordenação foi aberta |
| Pista "Memorando de 2023" | Otávio | Pede à direção que encerre a sessão; `acesso.log` aparece com o pedido negado (só quem pediu a sessão, Lívia e Marta, pode encerrá-la) |
| 15 passos de progresso (relógio por volta das 10:47) | Marta | Começou a garoar no vale |
| 35 passos (por volta das 11:27) | Marta | A nuvem desceu na encosta; a equipe espera para saber para onde ir |

O tempo lá fora usa a condição `progress`, a mesma conta do relógio fictício (pistas + relações + 3 por enigma). Quem está travado não recebe nada: marca o ritmo, não é dica. Não há prazo real; nada se perde.

Avisos na tela: no máximo três. Os que levam a algum lugar (com "Abrir") esperam a vez, até três na fila. Os simples, como "Pista guardada", aparecem na hora (se a tela estiver cheia de mensagens, a mais antiga volta para o começo da fila) e só dão lugar a outro depois de 2 s na tela. O que não aparecer continua não lido no aplicativo.

## Desfechos, por prioridade

1. **Mistério resolvido:** quatro respostas certas, cada uma com uma prova aceita, mais "Quem mentiu?", "A origem do sinal" e "A caminhada".
2. **A pessoa errada:** qualquer resposta que culpe Davi.
3. **Caso encerrado cedo demais:** qualquer resposta que aceite a versão da despedida.
4. **Investigação incompleta:** todo o resto, inclusive acertar sem provas.

Desfechos equivocados citam só pistas já coletadas, para não entregar o que falta. Só o desfecho resolvido mostra a linha do tempo real (campo `timeline`) e as pistas que passaram despercebidas. Todos mostram o tempo de jogo, que só conta com a página à vista, e um bloco fechado, **Sua partida, minuto a minuto**, com o minuto de cada enigma resolvido (erros e dicas), dos enigmas tentados sem sucesso e de cada relatório. Ele só cita nomes de enigmas, nunca respostas, e serve sobretudo ao playtest. Nada sai do navegador.

## A observar em playtest

- Duração real. A meta de 20 a 40 minutos **não foi medida com pessoas**. O caso tem cerca de 2.400 palavras em 53 itens, então quem resolve rápido pode terminar antes de 20.
- As opções da conclusão ainda podem sugerir a resposta, mesmo aparecendo só depois de dois enigmas.
- Se jogadores percebem que podem relacionar pistas sem ajuda.
- Se a pista do relógio é encontrada sem dica.
