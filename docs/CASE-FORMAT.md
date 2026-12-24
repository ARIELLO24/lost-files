# Formato dos casos

Um caso é um JSON em `src/cases/<id>/case.json`, validado ao iniciar por `parseCase`. A fonte da verdade é `src/engine/schema.ts`. Campos desconhecidos são recusados e nenhum código é aceito.

IDs usam minúsculas, números e hífen, e não devem mudar depois de publicados: saves os citam. Só acrescentou conteúdo? Mantenha `version`: saves antigos continuam valendo. Mudou ou removeu regra ou ID? Aumente; saves antigos serão recusados com aviso.

## Partes

| Campo | Conteúdo |
|---|---|
| `computer` | Dono (`user`) e lugar (`place`) mostrados quando o computador inicia; `owner` é o personagem dono da conta, cuja foto aparece na entrada |
| `characters` | Contatos: nome, papel e `portrait`, a imagem de perfil (um nome de `src/apps/art.ts`) |
| `items` | O que se lê: `document`, `image`, `email`, `chat`, `page` |
| `evidence` | Pista, com `source` apontando para um item |
| `links` | Relação entre duas pistas; `pairs` lista os pares aceitos |
| `puzzles` | Enigmas, com pré-condição, regra, 3 dicas e recompensa |
| `events` | Condição e efeitos (`unlock`, `notify`), disparados uma vez |
| `conclusion` | Condição que libera a conclusão e o aviso mostrado antes |
| `theory` | Perguntas da conclusão |
| `endings` | Desfechos; vence o de maior `priority` cuja condição valha |

`author` em uma página (opcional) mostra quem publicou, com a foto de perfil se for o nome de um personagem ou as iniciais se não for.
`site` em uma página (opcional) é o nome do site: aparece no cabeçalho e no rodapé da página, na aba e nos favoritos do Navegador, com um ícone da inicial numa cor fixa.

`timeline` em um desfecho (opcional) é a lista `{ time, text }` do que aconteceu de fato, mostrada no fim. Só é aceita em desfecho com `verdict: "resolvido"`, porque conta a solução.

`attachments` em um e-mail lista IDs de itens, abertos no aplicativo de cada um.

`lockedNote` em um item faz com que apareça trancado, com esse aviso, antes de ser liberado. Sem ele, o item fica oculto.

## Condições

```json
{ "type": "all", "of": [
  { "type": "puzzle", "id": "relogio" },
  { "type": "any", "of": [{ "type": "evidence", "id": "ev-a" }, { "type": "link", "id": "link-b" }] }
] }
```

Tipos: `always`, `evidence`, `puzzle`, `link`, `theory` (só em desfechos), `proof` (só em desfechos), `progress`, `all`, `any`.

`progress` vale quando o jogador soma `at` passos, a mesma conta do relógio fictício (pistas + relações + 3 por enigma): `{ "type": "progress", "at": 15 }`. Como só cresce, pode liberar conteúdo.

`proof` vale quando a prova citada para a pergunta `field` está em `of` (ids de pistas ou de relações): `{ "type": "proof", "field": "autoria", "of": ["ev-portaria", "ev-rascunho"] }`. Para exigir resposta e prova, combine `theory` e `proof` num `all`. O save guarda as provas citadas em `cited` (pergunta → id); só dá para citar pista guardada ou relação descoberta. Saves anteriores, sem esse campo, começam com `{}`.

## Regras de enigma

```json
{ "type": "fields", "fields": [
  { "input": "number", "id": "minutos", "label": "Minutos", "answer": 10 },
  { "input": "select", "id": "cor", "label": "Cor", "answer": "azul",
    "options": [{ "id": "azul", "label": "Azul" }, { "id": "verde", "label": "Verde" }] }
] }
```

```json
{ "type": "order", "items": [{ "id": "b", "label": "B" }, { "id": "a", "label": "A" }, { "id": "c", "label": "C" }], "answer": ["a", "b", "c"] }
```

Linha do tempo montável. `offset` é quanto o relógio errado está adiantado, em minutos. Fatos `certo` entram sozinhos quando a pista `evidence` é marcada; fatos `errado` ficam soltos até o jogador digitar a hora real (`time`, que deve ser `recorded` menos `offset`); fatos `calculado` entram quando `when` vale. O enigma se resolve quando todos os fatos `errado` estão no lugar. `spans` desenha uma faixa entre dois fatos quando os dois já estão na linha.

```json
{ "type": "timeline", "offset": 47, "from": "18:30", "to": "22:15",
  "facts": [
    { "id": "sai", "label": "Helena sai", "evidence": "ev-portaria", "clock": "certo", "time": "19:05" },
    { "id": "nota", "label": "Última nota", "evidence": "ev-nota", "clock": "errado", "recorded": "19:43", "time": "18:56" },
    { "id": "curva", "label": "Passa pela curva", "evidence": "ev-trilha", "clock": "calculado", "when": { "type": "puzzle", "id": "caminhada" }, "time": "19:35" }
  ],
  "spans": [{ "label": "Otávio na estação", "from": "entra", "to": "sai-otavio" }] }
```

O save guarda os cartões já postos em `placed` (id do fato → hora). Saves anteriores, sem esse campo, começam com `{}`.

Para o minuto a minuto do desfecho, o save também guarda `solvedAt` (enigma → segundo de jogo em que foi resolvido), `misses` (enigma → tentativas erradas; na linha do tempo, cada hora errada conta uma) e `endedAt` (desfecho → segundo de jogo em que foi visto pela primeira vez). Os três começam com `{}` em saves antigos. Um save é recusado se citar enigma ou desfecho que não existe, que não foi resolvido ou visto, ou um segundo maior que `playSeconds`.

Campo de resposta digitada, comparado sem maiúsculas, acentos, pontuação nem artigo inicial:

```json
{ "input": "text", "id": "bilhete", "label": "Quem levou o bilhete?", "answers": ["Davi", "Davi Sarmento"] }
```

Com `"terminal": "copia_protegida"`, o enigma se resolve no Terminal com `desproteger copia_protegida`, uma pergunta por vez (os `label` dos campos). O Painel mostra o comando e as dicas. Só aceita regra `fields` sem campo `select`.

## O que a validação recusa

IDs duplicados, referências quebradas, item que nenhum evento chega a liberar, linha do tempo fora do desfecho resolvido, respostas fora das opções, enigma de ordem que já começa resolvido, enigma do Terminal com campo de escolha, regra que não é `fields` ou nome repetido, prova inexistente, prova fora de desfecho ou para pergunta inexistente, prova que a exploração completa não alcança, linha do tempo cuja hora real não é a registrada corrigida, fato fora do intervalo `from`–`to` ou faixa que cita fato inexistente, enigma que a exploração completa não consegue resolver, pistas, enigmas, relações, eventos ou desfechos inalcançáveis, bloqueio circular e ausência de um desfecho padrão com condição `always`.

## Imagens

Coloque o arquivo (SVG, WebP ou outro formato que o navegador abra) em `src/assets/case/`, registre em `src/apps/art.ts` e cite o nome em `asset`. `alt` é obrigatório, e tudo que for necessário para resolver um enigma deve estar também em `body`.
