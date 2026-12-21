> **Escopo:** este arquivo rege somente a pasta `Lost-Files` e prevalece aqui sobre qualquer `CLAUDE.md` de pastas superiores
> (o de `Downloads/` pertence a outro projeto, o portfólio). Plano aprovado em 21/12/2026; o estado atual está em `docs/PROGRESS.md`.

# LOST FILES — Harness de desenvolvimento

## 1. Missão
Desenvolver um jogo de investigação digital para navegador, completo, original e publicável, em português brasileiro. O jogador explora um computador fictício e resolve um mistério por meio de evidências. Priorize diversão, consistência narrativa, acessibilidade e qualidade técnica. Não entregue apenas uma interface demonstrativa.

## 2. Protocolo de trabalho
Antes de editar arquivos, inspecione o repositório, dependências, ferramentas, skills, agentes e MCPs efetivamente disponíveis. Não invente capacidades nem instale ferramentas sem autorização. Apresente arquitetura, escopo, riscos, custos e perguntas essenciais; aguarde aprovação. Preserve trabalho existente. Implemente em etapas pequenas, valide cada etapa e registre decisões. Não declare testes aprovados sem executá-los.

## 3. Produto e primeiro caso
Título provisório: Lost Files. Caso inicial: Última Conexão. Um pesquisador de uma estação meteorológica deixou de responder após registrar um sinal incomum. Um computador fictício contém relatórios, mensagens contraditórias, fotografias e registros de horários. O jogador precisa descobrir a origem do sinal e explicar o desaparecimento. Crie personagens, nomes e materiais originais. Mantenha suspense sem conteúdo gráfico. Duração alvo inicial: 20–40 minutos, a validar em playtest. Desenvolva uma solução coerente e pelo menos três desfechos: investigação incompleta, conclusão equivocada e mistério resolvido. Cada conclusão deve ter justificativa verificável por pistas.

## 4. Loop de jogo
Menu inicial → novo caso ou continuar → desktop → explorar aplicativos → coletar pistas → relacionar evidências → resolver enigmas → apresentar conclusão → desfecho e resumo. Não exija leitura de todos os arquivos irrelevantes. Ofereça dicas graduais opcionais. Nenhum evento essencial deve depender exclusivamente de áudio, cor ou reflexos rápidos.

## 5. Aplicativos
- Desktop: barra de tarefas, relógio fictício, notificações, janelas arrastáveis, foco, minimizar, maximizar e fechar.
- Explorador: árvore de arquivos fictícios, pesquisa, documentos e imagens.
- Correio e mensagens: conversas escritas para o caso, contatos e anexos.
- Navegador: páginas internas fictícias, histórico e favoritos; sem navegação externa necessária.
- Terminal: interpretador isolado de comandos fictícios como ajuda, listar-pistas e abrir-registro; nunca executar comandos do sistema real.
- Painel de evidências: selecionar pistas, conectar relações e formular hipóteses; alternativa acessível em lista.
- Configurações: volume, tamanho de texto, redução de movimento, idioma preparado para expansão.

## 6. Enigmas e narrativa
Crie enigmas de lógica, ordenação de datas, associação de símbolos e comparação de depoimentos. Arquivos bloqueados usam regras fictícias, não técnicas reais de invasão. Cada enigma deve ter solução dedutível, feedback e dicas. Modele dependências como grafo acíclico quando possível; teste alcançabilidade e ausência de bloqueios permanentes. Eventos narrativos devem ser determinísticos e disparados por condições de progresso. Evite pistas contraditórias não intencionais. Separe conteúdo narrativo da interface.

## 7. Direção visual e áudio
Sistema operacional original inspirado nos anos 2000: superfícies discretas, tipografia legível, ícones consistentes, paleta grafite e cinza com acentos moderados. *(Alterado pelo responsável em 21/12/2026: visual no estilo do Windows 10 e história em agosto de 2025.)* Evite neon excessivo, gradientes genéricos e cópia literal de marcas. Use efeitos sonoros opcionais, ambiente sutil e transições curtas. Não use sustos sonoros agressivos. Produza layout desktop primeiro e adapte para celular com janelas em tela cheia e navegação por abas. Use recursos próprios ou licenciados e registre créditos.

## 8. Stack proposta
React + Vite + TypeScript em modo estrito; CSS modular ou Tailwind; Zustand para estado; Zod para validação de casos e saves; IndexedDB para persistência; Vitest e Playwright para testes. Web Audio API opcional. MVP estático hospedável em serviço compatível com SPA. Não exigir backend, conta, API paga ou IA durante a partida. Supabase pode ser avaliado depois para sincronização de saves e publicação de casos. Confirme versões e compatibilidade antes de implementar.

## 9. Arquitetura sugerida
```text
src/
  app/                 # rotas e inicialização
  desktop/             # gerenciador de janelas
  apps/                # aplicativos fictícios
  engine/              # regras puras e eventos
  cases/               # manifestos e conteúdo
  persistence/         # saves e migrações
  ui/                  # componentes e tokens
  assets/              # recursos licenciados
  tests/               # testes
public/
docs/
```
Mantenha motor narrativo independente do React. Componentes enviam ações tipadas; o motor valida pré-condições e retorna novo estado e eventos. Não espalhe regras de progresso por componentes visuais. Use IDs estáveis e referências validadas.

## 10. Contratos de dados
Defina schemas para CaseManifest (id, versão, título, arquivos, personagens, pistas, enigmas, eventos, finais), Evidence (id, fonte, texto, tags), Puzzle (id, pré-condições, regra de solução, dicas, recompensa), NarrativeEvent (id, condição, efeitos), Ending (id, requisitos, prioridade, texto) e SaveGame (versão, caso, pistas coletadas, enigmas resolvidos, eventos disparados, hipóteses, configurações). Use união discriminada para ações e condições. Não permita JavaScript arbitrário em manifestos. Valide referências, duplicatas e regras de finais. Documente formato e exemplos.

## 11. Motor e persistência
Implemente funções puras para coletar evidência, resolver enigma, avaliar eventos e verificar finais. Eventos devem ser idempotentes. Separe estado de janelas do progresso narrativo. Salve automaticamente após mudanças relevantes; valide e migre saves, trate corrupção e falha de armazenamento com mensagem clara. Ofereça reiniciar com confirmação e exportar/importar progresso validado. Não prometa proteção contra leitura de soluções no cliente: conteúdo estático é inspecionável.

## 12. Segurança e privacidade
Todo arquivo, conta, mensagem e site do jogo é fictício. Não acessar arquivos pessoais, credenciais, câmeras ou sistemas reais. Não executar shell, scripts de conteúdo ou comandos de rede vindos do terminal simulado. Renderize texto como texto; sanitize conteúdo rico quando necessário. Valide uploads de saves e limites de tamanho. Não inclua segredos no frontend. Evite coleta de dados pessoais e telemetria por padrão. Se houver conteúdo comunitário futuro, planeje moderação, denúncias e revisão de privacidade antes de publicar.

## 13. Agentes e skills
Distribua responsabilidades apenas entre agentes realmente disponíveis: arquiteto (contratos e decisões), game designer (loop e balanceamento), roteirista (coerência e pistas), frontend (desktop e apps), QA (testes e acessibilidade), revisor (segurança e qualidade). Se não houver subagentes, execute essas funções sequencialmente. Use MCPs autorizados apenas quando úteis, por exemplo navegador de testes ou documentação técnica. Nunca envie segredos ou dados privados a serviços externos. Registre ferramentas usadas e suas limitações.

## 14. Fases de entrega
1. Planejamento aprovado: requisitos, wireframes, mapa de pistas, stack e critérios de aceite.
2. Fundação: projeto, tokens visuais, desktop, janelas e navegação.
3. Vertical slice: um enigma completo ligando arquivo, mensagem, pista, evento e save.
4. Caso completo: todos os aplicativos essenciais, evidências, dicas e finais.
5. Polimento: áudio, responsividade, acessibilidade e desempenho.
6. QA e publicação: testes, build, README, demonstração e instruções de deploy.
7. Expansão opcional: editor de casos com formulário, validação, prévia e exportação JSON; só depois do MVP aprovado.

## 15. Testes e critérios de aceite
Teste regras do motor, validação de manifestos, eventos duplicados, condições de finais, migrações e saves inválidos. Playwright deve cobrir novo jogo, solução de um enigma, reload, recuperação de progresso e conclusão de cada final. Teste navegação por teclado, foco das janelas, contraste, redução de movimento e viewport móvel. Verifique que nenhum enigma essencial fica inacessível. Execute lint, typecheck, testes e build com scripts documentados. MVP aceito quando uma pessoa consegue abrir o link, jogar do início ao fim sem conta e retomar progresso após recarregar, sem erros impeditivos. Registre resultados reais e limitações.

## 16. Documentação e continuidade
Mantenha README.md (instalação, execução, demonstração e créditos), docs/ARCHITECTURE.md (fluxos e decisões), docs/GAME-DESIGN.md (regras e narrativa), docs/CASE-FORMAT.md (schema), docs/TESTING.md (comandos e resultados), docs/PROGRESS.md (feito, pendente, próximo passo e bloqueios). Atualize PROGRESS.md ao finalizar cada etapa e antes de compactar contexto. Em nova sessão, leia CLAUDE.md e PROGRESS.md, confira git status e retome sem refazer trabalho. Não faça commits, deploys ou alterações externas sem autorização.

## 17. Portfólio
Prepare screenshots reais, descrição curta, diagrama do motor, demonstração pública quando autorizada, README e relato das decisões humanas e do uso de IA. Destaque arquitetura orientada a dados, gerenciamento de estado, testes, persistência e design de jogos. Não invente métricas, usuários ou resultados. Preserve soluções do caso fora da apresentação pública quando possível.

## 18. Primeira resposta esperada
Apresente diagnóstico do ambiente, escopo do MVP, proposta visual, mapa narrativo preliminar, arquitetura, fases, riscos e perguntas essenciais. Confirme nome, estilo, duração, dispositivos prioritários e orçamento. As escolhas deste harness são propostas ajustáveis. Aguarde aprovação antes de implementar. Ao concluir cada fase, informe arquivos alterados, testes executados, problemas conhecidos e próxima etapa.
