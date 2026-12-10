# Arquitetura de carregamento do Basic

## Implementação atual

A inicialização foi dividida em três momentos observáveis:

1. **Bootstrap e editor:** leitura e normalização das configurações, migrações, extensões do editor, autocomplete, escrita e recursos que precisam estar disponíveis antes da interface do workspace.
2. **Workspace:** registro de homepage, calendário, navegação, espaços, ferramentas, projetos e integrações associadas. Esse grupo é registrado por `workspace.onLayoutReady()`, sem bloquear o restante do `onload()`.
3. **Descarregamento:** se o plugin for descarregado antes de o layout ficar pronto, o callback pendente é invalidado e não registra módulos em uma instância encerrada.

A ordem original das 27 chamadas de registro do workspace foi preservada. A ponte de compatibilidade com plugins externos, incluindo os observadores de integrações e o monitor do LanguageTool, também passou a iniciar nesta fase, sem atrasar o registro dos comandos do toolkit. Cada registro é isolado para que uma falha seja reportada no console sem impedir os registros seguintes.

## Compatibilidade e limites

- IDs de comandos, views, configurações persistidas e seletores DOM permanecem inalterados.
- O fallback executa os registros imediatamente em ambientes sem `onLayoutReady()`.
- Se o layout já estiver pronto, a fase é executada imediatamente.
- O carregamento tardio de integrações individuais ainda não foi ativado: elas continuam no mesmo grupo ordenado até que suas dependências sejam mapeadas. O monitor da ponte de compatibilidade é iniciado após o layout, mas seus recursos individuais ainda não são carregados sob demanda.
- O plano declarativo em `scripts/runtime-load-plan.js` valida domínios, dependências, ordem e cobertura dos 124 módulos do bundle.

## Validação

O pipeline verifica o plano, a ordem dos registros, o cancelamento no unload e a sincronização entre o template e `main.js`. A validação final de comportamento depende do CI e de testes no Obsidian desktop e Android.
