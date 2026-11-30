# Auditoria — Basic 16.1.0

Data: 2026-11-30. Escopo: repositório `Basic-AI-Tools-For-Writers` no commit `3a85c489` (release 16.1.0), clonado para revisão. Não houve mudança de esquema de configurações, IDs de comandos ou dependências. As correções de código abaixo são localizadas; o `main.js` distribuído foi reconstruído a partir das fontes para permanecer idêntico ao build.

## Metodologia

1. `npm run build` a partir de um checkout limpo — compilei o Visual Kit (vendored) e reconstruí `settings-search-index`, `main.js` e `styles.css` a partir das fontes autorais.
2. `npm run check` — sintaxe de todas as fontes JS, contrastes de bundle e CSS, auditorias V13 de DOM/CSS, auditoria estática de JS V16 e toda a suíte de regressão.
3. Investigações focadas nas duas falhas encontradas, com testes determinísticos antes e depois.
4. Revisão de segurança do código de produção, de configuração/CI e da documentação voltada ao usuário.
5. Reexecução completa do build, da auditoria e da suíte após cada lote de correções.

## Achados e correções

### 1. Teste de persistência de perfis quebrado por variável implícita (corrigido)

`tests/v13-profile-persistence-lifecycle.test.cjs:55` concatenava três fontes dentro de `vm.runInNewContext` e terminava com `writerV5RefreshEditors=()=>...`. Como `src/workspace/workspace-ux.js` começa com `'use strict'`, a atribuição a uma variável não declarada lançava `ReferenceError: writerV5RefreshEditors is not defined`. O gerador de perfis usa essa referência ao atualizar editores, então 9 casos do arquivo falhavam antes de exercitar a lógica. A correção declara a variável com `var` no fixture, preservando o hoisting necessário para o código estrito.

Verificação: 34/34 casos do arquivo passam (antes: 25/34).

### 2. Auditoria de CSS com complexidade quadrática (corrigida)

`scripts/css-v13-audit.js` calculava o número da linha de cada regra com `masked.slice(0, item.offset).split('\n')`. Com 4.351 regras em `styles.css`, isso era executado para cada regra: cada uma das sete chamadas de `analyze()` no teste `tests/v13-css-audit.test.cjs` levava ~17 s e o arquivo inteiro ~88 s, estourando o limite de 90 s do runner (`scripts/run-regressions.js:15`) de forma intermitente.

A correção passa a manter um contador de linhas incremental durante a varredura e armazena o valor no momento da abertura da regra. Também eliminou um `Array.prototype.indexOf` dentro do loop de comparação de declarações. As métricas permaneceram idênticas: 4.351 regras, 3.769 seletores, 456 seletores repetidos, 0 declarações idênticas, 189 overrides e 76 grupos complementares.

Verificação: `node scripts/css-v13-audit.js --check` caiu de ~17 s para ~1,9 s; o arquivo de teste de 88 s para ~2,3 s. Adicionei um caso de regressão que valida os números de linha através de comentários multilinha e blocos `@media`.

### 3. Documentação desatualizada (corrigida)

Os guias ativos linkados pelo README ainda anunciavam a versão 13.7.0. Atualizei para 16.1.0 em `docs/GETTING_STARTED.en.md:3`, `docs/GETTING_STARTED.pt-BR.md:3`, `docs/SUITES_AND_INTEGRATIONS.en.md:3` e `docs/SUITES_AND_INTEGRATIONS.pt-BR.md:3`. O requisito do Obsidian (1.11.4+) foi mantido.

`docs/guides/companion-compatibility.md:7` orientava procurar um comando **“Synchronization: open center”** que não existe; o nome registrado no código é **“Sync: open center”** (`src/core/unified-toolkit.js:540`). `CONTRIBUTING.md:8` referia diretórios `src/v*/` que não existem desde a reorganização por domínio; agora aponta para as pastas reais. `docs/BLOCKS.en.md:637` rotulava o alinhamento com marcadores curtos como 10.4.1, enquanto a versão pt-BR e o conteúdo da seção usam 10.4.9; alinhei os dois idiomas.

Finalmente, `README.md` e `docs/README.pt-BR.md` não listavam **Surfing** na tabela de plugins com suporte, embora o suporte exista em `src/workspace/home-utilities.js` e esteja documentado no guia de integrações. Adicionei uma linha em cada idioma descrevendo o cabeçalho nativo no desktop e o comportamento dos links no mobile.

### 4. Escritas de configuração sem tratamento de rejeição (corrigidas)

A revisão de segurança não encontrou execução dinâmica de código, injeção de HTML, *prototype pollution*, travessia de caminho em escritas no cofre nem segredos expostos em logs — com uma ressalva informativa: o Pixabay recebe a chave de API na URL da requisição (`src/editor/image-inserter.js:45`), exigência da própria API e já divulgada em `SECURITY.md`. Não há mudança a fazer nesse ponto.

Foram encontradas 30 chamadas “fire-and-forget” a `saveSettings()` (ou ao `save()` local de dois módulos) sem tratamento de rejeição. Se `data.json` estiver ilegível, a promise rejeitada gerava erro não tratado e, nos cinco casos com `.then(...)`, a atualização da interface nunca acontecia. Todas passaram a usar `void Promise.resolve(...).catch(e=>console.warn('[Basic] settings save failed:',e))`. O uso de `Promise.resolve` preserva a compatibilidade com a API assíncrona do Obsidian e com implementações síncronas usadas em testes. Nenhum dado ou comportamento de sucesso mudou.

Verificação: um teste de invariante em `tests/v16-lifecycle.test.cjs` varre todas as fontes e exige que toda chamada `void ... saveSettings()` tenha um `.catch` na mesma linha. `main.js` foi reconstruído e `npm run check` permanece com exit 0.

## Estado final

- `npm run build`: concluído sem erros (Visual Kit, índice de busca, `main.js` e `styles.css`).
- `npm run check`: **exit 0**, 181/181 arquivos de regressão aprovados, incluindo os novos testes.
- `npm audit --prefix vendor/visual-kit --omit=dev`: 0 vulnerabilidades.
- Configuração e CI revisados: scripts, versões, workflows, permissões e arquivos de release consistentes.
- `package.json`, `manifest.json`, `versions.json` e `styles.css` inalterados. `main.js` alterado apenas para refletir as 30 correções de tratamento de erro nas fontes.

## Limites

Esta é uma auditoria estática e de infraestrutura em um ambiente Termux/Android. Não substitui testes em Obsidian Desktop real (1280×720 e splits estreitos) ou Android com teclado/painéis nativos, nem validação de integrações de terceiros com rede. Ainda não foi executada validação visual com temas claros/escuros.
