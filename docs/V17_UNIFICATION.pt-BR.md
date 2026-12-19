# Unificação V17 — Basic 16.1.0

Data: 2026-11-30. Rodada de refatoração com permissão para mudanças maiores, desde que a suíte passe. Nenhuma chave salva, ID de comando, classe CSS/DOM ou nome de arquivo com versão foi renomeado: são identificadores estáveis usados por dados, hotkeys, temas e testes.

## O que foi unificado

### Navegação por teclado (uma única implementação)

`writerV13BindSettingsTabs` (configurações) e `writerV136BindProjectTabs` (abas de projeto) tinham dois algoritmos quase idênticos para Arrow/Home/End. Agora ambos chamam `writerBindTabStrip` em `src/core/ui-foundation.js`, que recebe seletor, marcador de propriedade, rótulo opcional, sincronização de `tabIndex` e a regra de fallback. O algoritmo unificado também trouxe para as abas de projeto as proteções que já existiam nas configurações: Shift+Arrow, IME em composição (`isComposing`/`keyCode===229`) e modificadores não navegam mais para outra aba. Cobertura ampliada em `tests/v13-interface-controls.test.cjs`.

### Rotina diária

- **Data local em vez de UTC:** o nome do arquivo do rascunho rápido da homepage usava `toISOString()`, criando a nota com o dia de amanhã para usuários a oeste de UTC perto da meia-noite. Passou a usar o dia local, como tarefas e calendário (`src/workspace/writing-home.js`), com teste que simula um relógio local diferente do UTC.
- **Semana com DST real:** o gráfico de atividade dos últimos sete dias usava janelas fixas de 24 h; em dias de mudança de horário uma nota podia ser contada duas vezes ou perdida. As janelas agora terminam na meia-noite local seguinte (`src/workspace/writing-home.js`), com teste em fuso com horário de verão.
- **Notas de calendário com BOM:** o parser principal e o wrapper de recorrência aceitam agora `\uFEFF` antes do `---`, como já fazia o scanner de tarefas (`src/workspace/writing-calendar.js`, `src/workspace/calendar-core.js`).
- **Um único parser de tarefas:** `writerV12TaskLines` delegava a um regex legado que ignorava listas numeradas, cercas, comentários e frontmatter. Agora delega ao mesmo scanner usado pelo painel (`src/writing/task-workbench.js`), com teste de paridade em `tests/v12-unified-toolkit.test.cjs`.

### Funções de IA

As tabelas de endpoint/autenticação de chat e listagem de modelos estavam duplicadas em `fetchModels` e `lookupAI`. Passaram a usar `WRITER_AI_ENDPOINTS`, `writerAIRequestInfo`, `writerAIModelsUrl` e `writerAIRequestError` no runtime legado (`scripts/templates/legacy-runtime-suffix.js.in`). Erros de transporte, que podiam conter a URL completa com a chave de API, agora são substituídos por uma mensagem genérica — o mesmo padrão já usado por tradução e gramática. Novos testes cobrem as rotas de quatro provedores e garantem que nenhuma chave/endpoint vaza em mensagens de erro (`tests/v13-core-workflows.test.cjs`). Os modelos padrão foram verificados e estão atuais; não houve mudança neles.

### Cobertura de testes

Cinco arquivos que existiam mas não eram executados pelo runner foram integrados: `css-community-lint`, `dictionary`, `v10-4-8`, `v10-4-9` e `v10-4-7` — este último teve mocks e asserções atualizados para a implementação atual. A suíte passou de 181 para **186 arquivos**.

## O que ficou de fora (decisão consciente)

- **Rótulos v13/v14/v15:** uma auditoria separada confirmou que não há versão antiga apresentada como atual. O que existe é identificador estável (chaves em `data.json`, IDs de comando, classes CSS, nomes de arquivo no manifest) ou documento histórico. Renomear quebraria dados salvos, hotkeys e testes sem ganho funcional.
- **Unificação da camada nativa de menu (editor/explorer/mobile):** envolve ordem de wrappers de terceiros e foi marcada como sensível no roadmap V16; sem testes de ordem de instalação não é segura.
- **Streaming SSE:** exigiria trocar `requestUrl` por `fetch` com parsers por provedor e validação real em Android por CORS. Fora do escopo desta rodada.
- **`customHeaders`:** chave declarada e nunca lida; corrigi-la exige definir política de cabeçalhos permitidos para provedores customizados.
- **CSS:** o build já remove 81 declarações duplicadas das fontes; sobram apenas diferenças de cascata intencionais e alguns nomes de classes antigos ainda emitidos pelo bundle. Mexer neles exigiria renomear seletores e sincronizar DOM/tests.

## Verificação

- `npm run build`: concluído sem erros; `main.js` regenerado a partir das fontes.
- `npm run check`: **exit 0**, 186/186 arquivos de regressão aprovados.
- Auditorias de CSS, DOM e JS V16: sem novos achados.
