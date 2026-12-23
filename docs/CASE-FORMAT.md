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

Tipos: `always`, `evidence`, `puzzle`, `link`, `theory` (só em desfechos), `all`, `any`.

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

## O que a validação recusa

IDs duplicados, referências quebradas, item que nenhum evento chega a liberar, linha do tempo fora do desfecho resolvido, respostas fora das opções, enigma de ordem que já começa resolvido, pistas, enigmas, relações, eventos ou desfechos inalcançáveis, bloqueio circular e ausência de um desfecho padrão com condição `always`.

## Imagens

Coloque o arquivo (SVG, WebP ou outro formato que o navegador abra) em `src/assets/case/`, registre em `src/apps/art.ts` e cite o nome em `asset`. `alt` é obrigatório, e tudo que for necessário para resolver um enigma deve estar também em `body`.
