# Arquitetura de carregamento e unificação do Basic

## Objetivo

Organizar a inicialização por responsabilidade, reduzir trabalho no caminho crítico e remover a aparência de módulos agrupados por versão histórica. A prioridade é preservar o comportamento funcional e medir equivalência antes de ativar carregamento tardio.

## Fases propostas

| Fase | Domínios | Política |
| --- | --- | --- |
| Bootstrap | core, platform, settings, persistence, compat | Inicialização imediata e estado compartilhado |
| Editor | editor, writing, blocks | Registro das extensões e ferramentas do editor |
| Workspace | workspace, projects | Ativação após a estrutura do workspace estar pronta |
| Optional | integrations | Ativação sob demanda, conforme disponibilidade e configuração |

O plano atual classifica 124 módulos: 21 em bootstrap, 50 em editor, 35 em workspace e 18 em integrações. A ordem original do manifesto é preservada dentro de cada fase.

## Estado da implementação

- O plano declarativo e o simulador estão implementados em `scripts/runtime-load-plan.js`.
- O comando `npm run check` valida o plano e a existência de todos os arquivos.
- Testes verificam ordem, cobertura de domínios, caminhos únicos e isolamento de falhas.
- O CI também executa esses testes explicitamente.
- O workflow passa a rodar em pushes na branch de performance e na branch de refatoração, além de PRs direcionadas à branch de performance ou à principal.
- **O plano ainda não controla o runtime real.** A ordem real de registros de `onload()` permanece inalterada nesta fase.

## Organização e nomenclatura

Os caminhos de implementação já estão distribuídos por domínio (`src/core`, `src/editor`, `src/writing`, `src/projects`, `src/workspace`, `src/integrations`, `src/platform`, `src/settings`, `src/persistence`, `src/compat` e `src/blocks`). O problema remanescente está principalmente nos IDs históricos usados como marcadores do bundle e em nomes de arquivos/scripts/testes que ainda carregam versões antigas.

Esses marcadores não são IDs persistidos pelo usuário, mas são usados pelo gerador de `main.js`, pelos mapas de auditoria e pelos testes de sincronização. A migração deve separar três conceitos:

1. Nome funcional do módulo, baseado no domínio e na responsabilidade.
2. Caminho físico atual do arquivo.
3. Marcador de origem do bundle, mantido apenas durante a transição para que mapas e builds continuem verificáveis.

Os IDs de comandos do Obsidian, chaves de configuração, nomes de views, eventos e seletores DOM são contratos de compatibilidade e não devem ser renomeados como parte de uma limpeza cosmética.

## Visual Kit e dependências de terceiros

A integração visual deve ser tratada como um recurso interno do Basic, não como uma versão ou plugin separado na arquitetura. Porém, a implementação compilada, os avisos de terceiros, as licenças e as verificações de dependência precisam permanecer enquanto o código correspondente for distribuído. Remover os nomes sem atualizar build, notices, testes e código compilado deixaria o pacote inconsistente.

## Próxima migração técnica

1. Extrair a sequência de registro de `onload()` em fases explícitas sem mudar a ordem relativa dos registros.
2. Criar uma tabela de dependências por módulo e identificar efeitos colaterais de execução.
3. Consolidar funções duplicadas e helpers globais com testes de equivalência.
4. Trocar os marcadores históricos por nomes funcionais e regenerar `main.js` no mesmo commit.
5. Desacoplar o bundle de integração visual sem remover licenças nem dependências.
6. Só então mover integrações comprovadamente independentes para ativação tardia.
7. Medir tempo de inicialização, custo de varreduras do cofre, listeners, timers, memória e uso mobile antes/depois.

## Segurança de carregamento

- Falha de uma integração opcional não pode derrubar o editor.
- Recursos que registram comandos, extensões, views ou eventos precisam de cleanup no unload.
- Eventos de layout devem ser registrados antes de depender da estrutura do workspace.
- Varreduras do cofre devem ser compartilhadas por operação e invalidadas em eventos relevantes.
- Nenhum recurso pode ser adiado se outro módulo depender dele durante a inicialização.
- Nenhuma alteração visual faz parte desta etapa.
