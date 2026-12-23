# Arquitetura

## Camadas

| Pasta | Papel | Pode depender de |
|---|---|---|
| `src/engine` | Schemas, regras puras, validação de casos | só Zod |
| `src/cases` | Conteúdo em JSON | `engine` |
| `src/persistence` | IndexedDB, versão, migração e validação de saves | `engine` |
| `src/app` | Inicialização, estado do jogo, menu, desfecho | todas |
| `src/desktop` | Janelas, barra de tarefas, avisos | `app`, `ui` |
| `src/apps` | Os sete aplicativos fictícios | `app`, `desktop`, `ui` |
| `src/ui` | Controles, ícones, sons, textos, tokens | (`controls.tsx` lê o estado do jogo) |

O ESLint impede `src/engine` de importar React, Zustand ou outras camadas e de usar `window`, `document`, `fetch` e similares.

## Fluxo de uma ação

1. Um componente chama `dispatch({ type: 'collect', item })`.
2. `reduce(caso, progresso, ação)` confere pré-condições e devolve `{ state, outcomes }`.
3. O motor dispara os eventos cujas condições passaram a valer, até estabilizar.
4. O estado do jogo guarda o resultado, enfileira a gravação e transforma `outcomes` em avisos e sons.

## Decisões

- **Condições sem negação.** O progresso só cresce, então nada liberado volta a fechar. Isso permite provar ausência de bloqueios com uma única exploração exaustiva em `findProblems`.
- **Liberação deriva de eventos.** Item citado por um efeito `unlock` começa fechado. Não há segunda lista de "itens liberados" para sair de sincronia.
- **Hipóteses só em desfechos.** Podem ser desfeitas; se liberassem conteúdo, quebrariam a regra acima.
- **Janelas fora do save.** Posição de janela não é progresso.
- **Inicialização é só encenação.** A fase `iniciando` aparece depois que o progresso já foi carregado e salvo. Pular ou fechar a página nesse momento não perde nada. Ela não mostra data nem hora, para não virar pista falsa.
- **Relógio fictício por progresso.** Nada depende de tempo real; os mesmos passos dão sempre o mesmo resultado.
- **TypeScript 6.0.** Em 21/12/2026 o `typescript-eslint` 8.76 não aceita TypeScript 7.
- **Visual inspirado no Windows 10, sem copiar marcas.** Barra escura, janelas brancas, azul de destaque e ícones planos lembram o sistema; nome, símbolo, ícones e paisagem são próprios. Cores em `src/ui/base.css`, ícones em `src/assets/icons`.
- **Paisagem calculada.** `node scripts/art/landscape.mjs` gera as duas imagens (dia e anoitecer) com um relevo procedural. Não há foto de terceiros. O script só roda sob demanda; o resultado fica no repositório.
- **Fotos do caso renderizadas.** `node scripts/art/fotos.mjs` monta cada cena em `scripts/art/fotos/*.py`, renderiza no Blender (Cycles, em segundo plano) e aplica o acabamento de câmera (cor, vinheta, grão) antes de gravar o WebP. Tudo é modelado por script: nenhum modelo, textura ou céu de terceiros. Exige Blender instalado (variável `BLENDER`), mas só para regerar; o jogo usa as imagens prontas. Detalhes que resolvem enigmas (a hora do relógio, a plaqueta, as anotações do caderno, as direções do mapa) também estão no texto alternativo e no corpo do item.
- **Perfis sem rosto.** Rosto humano gerado por script cai no estranho; um perfil com foto de bicho, objeto ou paisagem é comum e combina com cada pessoa. As fotos de perfil são decorativas (`alt` vazio): o nome e o papel ao lado já dizem quem é, e nenhuma pista depende delas.
- **Fontes do sistema primeiro.** Segoe UI e Consolas quando o aparelho tem; IBM Plex nos demais.
- **Lembrete do caso só repete o Painel.** Mostra contagens que já existiam, sem dica nova, e não aparece no celular.
- **CSS Modules**, sem Tailwind: visual muito próprio, poucos componentes, uma dependência a menos.
- **`tr('texto')` para idiomas.** O texto em português é a chave. Outro idioma exige um dicionário em `src/ui/i18n.ts` e um manifesto traduzido.

## Segurança

- Conteúdo é sempre texto escapado pelo React; não há `dangerouslySetInnerHTML`.
- O terminal compara texto com uma lista fixa de comandos. O navegador fictício só procura endereços no manifesto.
- O build inclui uma CSP sem scripts externos nem `eval` (Zod roda com `jitless`).
- Importação de save: limite de 256 KB, schema estrito e conferência de todos os IDs. A pessoa pode editar o próprio save; isso só afeta o jogo dela.
- A solução pode ser lida no código do site. Isso é inerente a um jogo estático.

## Falhas

| Situação | O que acontece |
|---|---|
| Save danificado | Aviso no menu, cópia em `save-danificado`, novo caso liberado |
| Save de versão mais nova | Aviso; o save fica no lugar até começar um novo caso |
| IndexedDB indisponível | Aviso; o jogo funciona e o progresso pode ser exportado |
| Jogo aberto em outra aba | A aba antiga para de salvar e oferece retomar, relendo o save (`BroadcastChannel`) |
| Caso inválido, arquivo que não carrega ou erro de renderização | Tela de falha com detalhes e "Tentar de novo"; o save não é apagado |
| Erro ao gravar | Aviso para exportar antes de fechar |
