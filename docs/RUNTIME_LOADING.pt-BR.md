# Arquitetura de carregamento do Basic

## Objetivo

Esta etapa introduz um modelo executável para organizar a inicialização por responsabilidade e validar a ordem proposta antes de alterar o runtime real. O modelo é deliberadamente uma simulação: ele não muda a ordem atual de registro do Obsidian nem adia recursos nesta primeira entrega.

## Fases propostas

| Fase | Domínios | Política |
| --- | --- | --- |
| Bootstrap | core, platform, settings, persistence, compat | Inicialização imediata e estado compartilhado |
| Editor | editor, writing, blocks | Registro das extensões e ferramentas do editor |
| Workspace | workspace, projects | Ativação após a estrutura do workspace estar pronta |
| Optional | integrations | Ativação sob demanda, conforme disponibilidade e configuração |

A ordem dos módulos dentro de cada fase continua seguindo o manifesto atual. Isso evita alterar acidentalmente sobrescritas, declarações ou dependências implícitas enquanto a arquitetura ainda está sendo mapeada.

## Simulação e isolamento

`scripts/runtime-load-plan.js` converte o manifesto em um plano de fases, valida IDs e caminhos únicos, confirma que todos os módulos pertencem a uma fase e simula falhas individuais. Uma falha de módulo não interrompe os demais módulos nem as fases seguintes.

Comandos:

- `node scripts/runtime-load-plan.js --check`: valida a presença das fontes e a integridade do plano.
- `node --test tests/runtime-load-plan.test.cjs`: testa a simulação, a ordem e o isolamento.

## Limites desta etapa

- Nenhum módulo foi removido ou carregado de forma tardia no runtime real.
- Nenhum ID de comando, chave persistida, seletor ou contrato DOM foi alterado.
- Os identificadores históricos do manifesto continuam temporariamente como marcadores do bundle; eles não definem a organização funcional final.
- Renomear arquivos e símbolos históricos será feito após mapear referências, testes, build e compatibilidade. O nome Visual Kit também precisa ser tratado como integração/procedência, não como uma fase de carregamento.
- A próxima etapa deve extrair o registro atual de `onload()` para uma sequência explícita de fases e validar a paridade funcional antes de ativar carregamento tardio.

## Regra de segurança

A otimização não pode mudar a disponibilidade de comandos, extensões ou views sem teste correspondente. A prioridade é medir, isolar e provar equivalência antes de reduzir o trabalho executado na inicialização.
