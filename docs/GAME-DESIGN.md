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

**Opcionais:** as relações "Quem abriu a porta 317", "O preço de uma assinatura" e "Davi não tinha o que esconder" enriquecem o caso, mas não são exigidas.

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
  L[3 relações: despedida, chuva, trilha] --> F
  T --> L
```

## Desfechos, por prioridade

1. **Mistério resolvido:** quatro respostas certas, "Quem mentiu?", "A origem do sinal", "A caminhada" e as relações da despedida, da chuva e da trilha.
2. **A pessoa errada:** qualquer resposta que culpe Davi.
3. **Caso encerrado cedo demais:** qualquer resposta que aceite a versão da despedida.
4. **Investigação incompleta:** todo o resto, inclusive acertar sem provas.

Desfechos equivocados citam só pistas já coletadas, para não entregar o que falta. Só o desfecho resolvido mostra a linha do tempo real (campo `timeline`) e as pistas que passaram despercebidas. Todos mostram o tempo de jogo, que só conta com a página à vista.

## A observar em playtest

- Duração real. A meta de 20 a 40 minutos **não foi medida com pessoas**. O caso tem cerca de 2.400 palavras em 53 itens, então quem resolve rápido pode terminar antes de 20.
- As opções da conclusão ainda podem sugerir a resposta, mesmo aparecendo só depois de dois enigmas.
- Se jogadores percebem que podem relacionar pistas sem ajuda.
- Se a pista do relógio é encontrada sem dica.
