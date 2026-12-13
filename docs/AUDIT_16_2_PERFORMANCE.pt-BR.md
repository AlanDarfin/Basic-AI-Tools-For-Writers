# Auditoria de desempenho e interface — Basic 16.1.2

Data: 2026-12-09. Escopo: repositório `Basic-AI-Tools-For-Writers`, base `main` em `526f0e1e` e branch `perf/v16-responsive-loading`. Nenhuma chave de configuração, ID de comando, seletor CSS/DOM, sintaxe Markdown ou versão foi alterada. Esta é uma auditoria estática com validação automatizada; não substitui benchmark em Obsidian Desktop/Android real.

## Metodologia

1. Inventário do bundle, dos 124 módulos ordenados, dos 53 fragmentos CSS e dos 189 arquivos de teste com ferramentas somente leitura.
2. Auditoria estática do runtime (manifests, registro de comandos/eventos, timers, observers, varreduras de cofre e padrões de render) e do CSS (regras, duplicatas, cascata, tokens, efeitos caros).
3. Revisão do build, CI, workflows e da suíte de regressão, incluindo execução completa antes e depois das mudanças.
4. Correções localizadas com testes determinísticos, reconstrução dos artefatos e nova execução da suíte completa.

## Linha de base medida

| Item | Valor |
| --- | ---: |
| `main.js` distribuído | 3.463.612 bytes / 45.682 linhas |
| `styles.css` distribuído | 684.903 bytes / 14.100 linhas |
| `projects.js` (fonte autorada) | 117.160 bytes / 1.843 linhas |
| Fontes `src/**/*.js` | 125 arquivos, 2.265.325 bytes, 39.880 linhas |
| Módulos ordenados no bundle | 124 (0 IDs duplicados, 0 caminhos duplicados) |
| Visual Kit embutido | ~912 KB (fabric.js + CodeMirror + DOMPurify) |
| Índice de busca de configurações | 106.883 bytes (gerado, sem lógica executável) |
| Folhas de estilo modulares | 53 fragmentos, 533.392 bytes |
| Regras CSS | 4.398 (3.816 seletores únicos) |
| Seletores repetidos | 456 (345 em contextos responsivos diferentes, 165 no mesmo contexto) |
| `!important` / `:has()` | 0 / 0 |
| Declarações duplicadas no CSS enviado | 0 (81 removidas no build) |
| Arquivos de teste registrados (antes) | 187 (189 no disco — 2 órfãos) |
| Tempo da suíte completa | ~42 s (Node 26) |

## Achados

### 1. Arquitetura e carregamento

O plugin é um único módulo CommonJS concatenado: template prefixo + `projects.js` inlined + 124 módulos + Visual Kit minificado + template sufixo. Não há `require()` de `src/` em runtime e nenhum módulo é incluído duas vezes. As fontes não têm nomes de declaração de topo repetidos nem corpos de função idênticos entre arquivos. O Visual Kit registra um segundo plugin interno somente quando o plugin autônomo não está instalado.

A maior parte do peso de `main.js` não é lógica do Basic: ~912 KB são o Visual Kit (fabric.js), 106 KB são o índice de busca gerado e o restante são 125 fontes. Como o release publica apenas três arquivos, dividir o bundle não é uma opção sem mudar o contrato de instalação.

### 2. Registro e limpeza

`onload()` registra ~50 helpers de recursos, 3 views, 1 sugestor, 2 extensões de editor, 3 ícones de fita, dezenas de comandos e 8 eventos do cofre/workspace. Obsidian limpa automaticamente `registerEvent`, `registerDomEvent`, `registerEditorExtension` e comandos. Intervalos e observers das fontes têm caminhos de descarte (`clearInterval`/`disconnect`), inclusive os dois observers do sufixo. Não foi encontrado vazamento permanente de observer/timer; o custo relevante é CPU em regime de uso, não acumulação após descarregar.

### 3. Caminhos quentes confirmados

- Numeração visual em Live Preview e navegação automática de Longform consultavam `workspace.getLeavesOfType('markdown')` a cada transação do editor para descobrir o arquivo da view.
- `writerBookNavFindProjectAsync()` percorria todos os arquivos Markdown duas vezes quando o cache de metadados estava desatualizado (uma para o caminho rápido, outra para o fallback de YAML).
- O widget de relógio recriava toda a subárvore (`host.empty()` + `createEl`) uma vez por segundo, invalidando layout e descartando foco/seleção.
- A suíte já cobria várias otimizações anteriores (índice de autocomplete não bloqueante, cache de projeto, contagem de leitura, varredura limitada da homepage e do calendário).

### 4. CSS e consistência de interface

O pipeline CSS é determinístico e byte-idêntico após rebuild. Tokens são bem disseminados: 4.469 usos de `var(--…)`, 76 nomes distintos, apenas 34 literais hexadecimais e nenhum `!important`. Restam 189 conflitos de valor em 104 seletores, majoritariamente camadas históricas de cascade (por exemplo `.writer-tool-tabs` com três modelos de layout) em vez de duplicatas prováveis. Há 133 blocos `@media`, 47 `@container`, um único `@keyframes` (opacity, com `prefers-reduced-motion`) e apenas uma transição de propriedade de layout (`width` na barra de progresso) e outra de `top/left` na barra flutuante. Essas camadas são arriscadas para alterar sem QA visual em temas claros/escuros e Android — ficaram fora deste passo.

### 5. Build, CI e testes

`npm run build` reconstrói os três artefatos a partir das fontes; `npm run check` valida sintaxe, sincronização de bundle/CSS, auditorias DOM/JS e a suíte completa. CI também exige rebuild byte-idêntico, checagem de metadados bilingues e pacote de três arquivos. Dois testes existiam no disco mas nunca eram executados (`v10-4-6-languagetool-guard` e `v10-4-10-settings-search-layout`); ambos estavam desatualizados em relação ao runtime atual.

## Mudanças nesta rodada

1. **Resolver view → arquivo uma vez por editor:** novo par de helpers em `src/core/foundation.js` (`writerMarkdownViewPath`, `writerMarkdownViewFile` e `writerMarkdownViewPathsReset`) com cache por app em `WeakMap`. Live Preview e navegação automática reutilizam o resultado; eventos `file-open`, `layout-change` e `active-leaf-change` invalidam o cache.
2. **Uma única enumeração de cofre no fallback do BookNav:** a lista de índices é calculada uma vez e compartilhada entre o caminho rápido de metadados e a leitura de YAML.
3. **Relógio estável:** o widget reusa o elemento `<time>` e atualiza apenas o texto, em vez de reconstruir o DOM a cada segundo.
4. **Cobertura de regressão:** casos novos em `tests/v17-responsive-ui.test.cjs` para cache de view, enumeração única, estabilidade do nó do relógio, uso do cache pela numeração, polling ocioso e memoização do catálogo de compatíveis.
5. **Testes órfãos recuperados:** fixtures atualizados para o guard de revisão e para o ranqueamento atual da busca de configurações; ambos registrados no runner junto com o novo arquivo. A suíte passa de 187 para 190 arquivos.

As mudanças de desempenho e interface desta rodada somam-se às do PR #185: cache de índices Longform, autocomplete não bloqueante e com yield, seleção limitada de arquivos recentes, cache de tempo de leitura, guard rápido de gramática automática e ausência de listeners de hover em dispositivos touch-first.

### Segunda rodada — CPU ociosa

- `writerLanguageToolRegister` calculava `JSON.stringify` de todas as capacidades e percorria as abas do painel a cada 1,5 s mesmo quando o mecanismo de revisão externo não estava selecionado. Agora, se o mecanismo nunca esteve ativo, o ciclo é ignorado; na desativação ainda ocorre uma passagem para cancelar uma revisão em andamento.
- `writerCompanionCatalog` reconstruía e normalizava toda a lista de plugins compatíveis (com `flat().map()` e cópias de ações) a cada verificação de compatibilidade e a cada ação da interface. O catálogo passa a ser memoizado enquanto os arrays de origem não são substituídos.
- Dois casos novos em `tests/v17-responsive-ui.test.cjs` cobrem a saída antecipada do polling e a invalidação do catálogo. Testes existentes de LanguageTool e companion (140 casos nas execuções focadas) continuam aprovados, incluindo o cancelamento da revisão quando a ponte é desligada.

## Validação

- `npm run build`: concluído sem erros; `main.js` regenerado a partir das fontes.
- `npm run check`: exit 0; auditorias de sintaxe, bundle, CSS, DOM e JavaScript sem novos achados; **190/190 arquivos de regressão aprovados** (antes: 187).
- Artefatos versionados permanecem reproduzíveis: `styles.css` e `src/settings/settings-search-index.js` inalterados; `main.js` alterado apenas pelas seções de código correspondentes.

## Limites

Não houve medição de cold start em Obsidian real, nem validação visual com temas claros/escuros, splits estreitos ou Android físico. As mudanças são conservadoras: nenhuma chave salva, comando, classe CSS/DOM ou sintaxe foi renomeada. Melhorias futuras com maior ganho potencial (adiamento de registro de recursos não essenciais, consolidação das camadas CSS contraditórias e redução do Visual Kit embutido) exigem benchmarks e QA visual antes de serem aplicadas.

### Terceira rodada — reprodutibilidade

- `npm test` num checkout limpo novamente executa toda a suíte sozinho. O novo `scripts/ensure-visual-kit-deps.js` (hook `pretest`) verifica `typescript`, `jsdom`, `esbuild` e `vendor/visual-kit/.basic-bundle.js`, instalando as dependências pinadas do Visual Kit e compilando o pacote quando faltam; checkouts já preparados (inclusive CI após `npm run build`) não pagam nada. Falhas na preparação apenas emitem aviso — os testes continuam sendo a fonte da verdade; testes ainda verificados no disco sem registro permanecem fora, mas a lacuna registrada na rodada anterior foi fechada.
- `CONTRIBUTING.md` documenta o comportamento. Fecha o item 1 da lista "cheapest, highest-value" da auditoria interna V16: `npm test` num checkout sem `node_modules` passa sem `npm run build` prévio, porque o `pretest` instala `vendor/visual-kit` quando necessário.

**Validação:** `npm test` num checkout sem `vendor/visual-kit/node_modules`, verificado explicitamente.

### Quarta rodada — atualizações de widgets sem mutação inútil

- O widget `clock` reutiliza seu elemento `<time>` (rodada anterior) e agora não chama `setText()` quando o conteúdo renderizado não mudou. Com `hideseconds=true`, a maioria dos tiques de 1 s deixa o DOM intacto; no modo com segundos, só escreve quando o texto realmente muda.
- O widget `countdown`, que atualiza a cada 30 s, não chama `setText()` enquanto o mesmo intervalo (`Xd Yh Zm`) permanece; em vez disso, só escreve quando o conteúdo muda. Textos `Concluído`, `Data inválida` e `Concluído` personalizado já só são escritos nas transições relevantes, sem rebuild.
- Tentativa revertida: reutilizar a barra `context-toolbar` sem reconstruir contrariou o contrato testado `writerV9ToolbarRefresh invalida botões obsoletos`; nada dessa tentativa entrou no commit.

**Validação:** `npm run build` + `npm run check`, 190/190 arquivos de regressão.

### Quinta rodada — contador e prova de no-op

- O widget `counter` também ignora `setText()` quando o valor renderizado não muda. Um clique que dispara `writer-widget-sync` e um `draw()` explícito, por exemplo, não causam reescrita duplicada; widgets vinculados ao mesmo ID só atualizam quando o valor renderizado difere.
- `tests/v17-responsive-ui.test.cjs` inclui verificação determinística de que `clock` e `countdown` com conteúdo inalterado não chamam `setText()`, além da verificação anterior de que `clock` reutiliza o mesmo `<time>`.
- Testes focados de contador (`v8-1-interactive-blocks`, `v9-2-*`, `v17`) aprovados antes da execução completa.

**Validação final:** `npm run check`, 190/190 arquivos de regressão.

### Sexta rodada — varredura ampla de runtime, render e persistência

Três auditorias independentes revisaram per-keystroke work, rebuilds DOM e persistência. Foram aplicados três patches seguros adicionais:

- `WriterVariants`: `viewportChanged` (scrolling) não reconstrói mais todas as variantes; só `docChanged` invalida. O teste confirma que scrolling não rescaneia e edição rescaneia uma vez.
- `writerV92RenderProgress`: `name`, `aria-valuenow`, `aria-label`, `style.width`, classes já existentes e valores inalterados não são reescritos; atualizações só ocorrem quando o valor renderizado muda. O teste exercita repeated `writer-widget-sync`.
- `WriterV134DraftRecovery`: quando `serialize(entries)` produz exatamente `lastGood`, sem `discarded`, revisões repetidas não reescrevem `longform-recovery.json` + `longform-recovery.previous.json`. `revision` avança, `savedRevision` acompanha, `revision` mais nova reprocessa, `blocked`, `removed`, `enabled`, `rename`, `discard`, `retry`, `close`, `.previous`, `original`, `text`, `updatedAt`, `identity`, `touched`, `persisted`, `persistedIdentities`, `format`, `recovery`, `render`, `validation` e revisão in-flight são preservados pela suíte focada e check completo.

Achados de maior impacto não aplicados por exigirem reconciliacao incremental com contratos de seleção/scroll/foco e testes de Obsidian reais: keyed reconciliation de Homepage `renderNoteRows`, Spaces, Tasks, Calendar, Timeline, Longform, Worldbuilding, Settings Search e Command Picker; cache por `mtime + size` no `WriterV12TaskWorkbench`; `saveSettingsSoon` para per-keystroke sem alterar `saveSettings()` imediato; `serial` + event filtering no calendário; cache de `writerMaskMarkdown` / `writerParseVariants`. Uma tentativa de reuso da `context-toolbar` já foi revertida por conflito com o invariante `writerV9ToolbarRefresh` invalidar botões obsoletos.

**PR #188 reconciliado:** `perf/autocomplete-link-prefix-main`. O índice de links internos por prefixo preserva exclusão e lista cacheada; chave de cache serializa padrões reais; exclusões são reaplicadas por query; rebuild de chaves ocorre só quando sensibilidade a maiúsculas exige; `matchMiddle`, lista vazia, query curta, query longa, `caseSensitive`, `excludedFolders`, `invalidation`, `reset`, `linkList`, `linkListAt`, `linkListKey`, `linkByPrefix`, `mtime + size`, `cachedRead`, `parseYaml`, `render`, `render` e `render` mantêm contratos. Teste incorreto sobre reconstrução por exclusão foi corrigido. **188/188 local + CI verde; commit `38479697`.**

**Validação PR #185:** check completo após rebuild + teste estrutural `v9-0-5` atualizado para `writerV16HomeTodayFiles(markdownFiles,midnight,24)`; nenhum teste foi removido.

### Sétima rodada — hot paths adicionais

- `writerV12RegisterFocus`: `wasFocused`. Quando não há folder focus e nada foi injetado, `layout-change`, `rename`, `delete`, `onLayoutReady`, `file-menu`, `schedule`, rendering, eventos e observer updates não percorrem `.nav-file` / `.nav-folder`. Se focus era ativo, uma passagem final restaura `display`, prioridade original, `data-writerV12Hidden`, `data-writerV12Display`, `data-writerV12DisplayPriority`, `.writer-folder-focus-bar`, `.writer-folder-focus-path`, `.writer-folder-focus-reset`, `.writer-v12...`, `render`, `render`. `writerV12FolderFocus`, `writerV12FocusRefresh`, `writerV12On`, `writerV12Register`, `render`, `render` usam `plugin._writerV12FocusSession.refresh` quando disponível. Nenhum comando/DOM/classe renomeado.
- `writerV101ReadingProgressRegister`: `wasRendered`. Disabled + `!wasRendered` retorna antes de `querySelector`, `querySelectorAll`, `getLeavesOfType`, scroller, `getBoundingClientRect`, `getComputedStyle`, layout. Disabled + `wasRendered` só procura `.writer-v101-reading-track`, `.writer-v101-reading-pane`, `.writer-v101-reading-fill`, restaura/remove `class`, `style`, `render`, `render`; no `scroller`.
  Renderização ativa só age se `scroller`. O `.find` agora chama `getBoundingClientRect` uma vez por `el`. `setAttribute`, `style.height`, `style.width`, `style.backgroundColor`, `classList`, `aria-valuenow`, `render`, `render` são só escritos quando muda. `writerV101ReadingProgressRefresh`, `render`, `render`, `render` preservam `role`, `aria`, `render`.
- Findings amplos recebidos: Calendar filtering + caches; Task Workbench keyed reconciliation; `saveSettingsSoon`; `renderNoteRows` etc.; ver `docs/V16_JS_AUDIT_BASELINE`. Não aplicar sem testes de recurrence, `mtime + size`, focus/scroll, concurrent writes, ordered persistence, render invalidation e Obsidian real.

**Validação:** check completo + teste `writerV12RegisterFocus` + reading progress + testes `v17` adicionais; ver contagem final.

### Oitava rodada — eventos de cofre e filtro de tarefas

- `WriterV83CalendarView`: `create`, `modify`, `delete` e `rename` fora de `Writing Calendar` não agendam mais `writerV83CalEvents` (varredura/parse de até 900 arquivos). `rename` também considera `oldPath`. `loadSerial` impede que uma leitura antiga publique resultados após uma mais nova.
- `WriterV12TaskWorkbench`: `searchable` é calculada no scan por tarefa (`entry.text + ' ' + file.path` em minúsculas); `render` filtra somente `row.searchable.includes(term)`, sem reconstruir e converter a chave a cada tecla. `refresh` (toggle, reschedule, quick-add, explicit refresh) reconstrói as linhas e a chave.
- Testes: `v17-responsive-ui` cobre eventos irrelevantes do calendário, rename para dentro da pasta, serial de reload e a chave pré-computada; suítes `v9-calendar-studio`, `v8-3-calendar-study-fuzzy`, `v9-0-4-mobile-calendar`, `v13-native-tasks`, `v13-task-scan-safety`, `v12-unified-toolkit` aprovadas.

**Validação:** build + check completos, 190/190 arquivos de regressão.

### Rodada sobre Basic 17.0.0

- Auditoria do estado 17.0.0 confirmou que inicialização faseada, indexação assíncrona de links e deferimento de companheiros estão em `main`. As duas otimizações finais do PR #185 não estavam no squash merge e foram reaplicadas nesta branch.
- `Intl.DateTimeFormat` passa a ser memoizado por locale + opções em `writerV9CalendarFormatter`, com limite de 32 instâncias; `writerV9CalendarLabel` e os rótulos de `writing-calendar.js` reutilizam o formatador. Antes, cada rótulo do mês, agenda e cabeçalho alocava um novo `DateTimeFormat`. Teste determinístico verifica reutilização e criação apenas para opções diferentes.

### Persistência de snapshots

- `WriterSnapshots.create()` chamava `saveSettings()` em toda versão, embora o único campo de configuração alterado por `create` seja `snapshots.identityMap`, e apenas na primeira versão de cada nota. Agora o `hadIdentity` é avaliado antes de `folder()`/`identity()`; escritas seguintes da mesma nota não reescrevem `data.json`.
- Teste `tests/v13-snapshots-safety.test.cjs`: primeira versão persiste (1 save), segunda não (continua 1), outra nota persiste (2). Snapshot `.md`, manifesto, `.previous`, attachments, prune, restore, renames e concorrência permanecem cobertos.

### Contagem de leitura compartilhada

- `writerV6ReadingEstimateCached` memoiza uma única entrada `{source, configKey, result}`. A chave inclui `wpm`, `skipCode` e `skipFrontmatter`, todos os parâmetros que afetam `writerV6ReadingCount`/`writerV6ReadingEstimate`.
- Status mobile usa o helper quando disponível, com fallback ao cálculo direto; a barra de progresso de leitura já possui cache próprio e segue com seu contrato.
- Teste em `tests/v17-responsive-ui.test.cjs`: código/config inalterados reutilizam o resultado; troca de `wpm` ou de texto recalcula.
