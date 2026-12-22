## 19.5.0 — Limpeza de módulos e indexação incremental

- Removidos completamente o recurso Notas relacionadas (Discovery) e o Story Graph: módulos, registros, comandos, configurações, estilos e testes exclusivos.
- Mantidos os recursos independentes que compartilhavam o antigo arquivo: lixeira, resumo de leitura e integração local com Zotero.
- Ao editar uma nota, o autocomplete invalida somente o vocabulário daquela nota; o índice de nomes para links internos permanece em cache. Criação, exclusão e renomeação continuam invalidando o índice de caminhos.
- Estatísticas da homepage evitam uma alocação temporária desnecessária e a contagem de atividade encerra a busca após encontrar o dia correspondente.
- Configurações antigas de Discovery e Story Graph são descartadas durante a migração, sem alterar notas ou outros dados do cofre.
- Testes atualizados para proteger as remoções e a nova política de invalidação.

[Notas completas em português e inglês](docs/releases/19.5.0.md)

## 19.0.0 — Interface nativa e consistência visual

- Tokens compartilhados do Basic agora acompanham as variáveis nativas do Obsidian para cores, raios, espaçamento, foco e altura dos controles.
- Botões, campos e seletores padrão usam uma altura comum derivada do tema; tamanhos especiais de ícones e alvos de toque móveis permanecem intencionais.
- Removidos aliases CSS redundantes e sem uso.
- Adicionada uma suíte de regressão para proteger a integração com temas e impedir a volta de alturas fixas e escaladas visuais no CSS distribuído.
- Nenhuma funcionalidade de escrita, IA, LanguageTool ou tradução foi removida nesta versão.

[Notas completas em português e inglês](docs/releases/19.0.0.md)

## 18.0.0 — Variantes de escrita e histórico previsível

- Limpeza com foco em escrita: removidos o módulo independente de calendário, a camada genérica de compatibilidade com plugins, o subsistema de sincronização e o Media Gallery.
- Mantidas a conexão dedicada do LanguageTool, as opções de tradução, Social Post Cards e Fictional Chats.
- Parser de alternativas com IA mais robusto: preserva parágrafos, listas e Markdown, aceita formatos de provedores diferentes e rejeita respostas malformadas, duplicadas ou equivalentes ao original.
- Sugestões da revisão gramatical podem virar variantes sem descartar o texto original; seleções obsoletas e delimitadores inválidos são recusados.
- Controles de edição respeitam o módulo Variantes desligado; a geração com IA ganhou um controle independente, sem desativar a edição local.
- Snapshots explícitos evitam cópias automáticas duplicadas na mesma janela; a restauração mostra uma prévia e informa corretamente se haverá backup.
- Mantida a proteção de anexos existentes e a compatibilidade das chaves de configuração, comandos e conteúdo Markdown.
- Novidades e documentação sincronizadas em português e inglês.

[Notas completas em português e inglês](docs/releases/18.0.0.md)

## 17.8.0 — Revisão integrada com LanguageTool externo

- Painel de revisão oferece verificação manual pelo plugin externo selecionado, com próxima ocorrência, limpeza de sugestões e configurações em ações secundárias.
- Estados de disponibilidade, solicitação, execução, sucesso e falha com anúncio acessível e feedback visual compatível com movimento reduzido.
- Pop-up móvel apresenta categoria e trecho contextual destacado; revisão sem achados ganha estado vazio explícito.
- Mantida a propriedade do LanguageTool externo sobre sugestões, preferências e verificações; o Basic não duplica nem envia conteúdo por conta própria nesse modo.
- Cobertura de regressão bilíngue para comandos, contexto do editor, estados e layout responsivo.

[Notas completas em português e inglês](docs/releases/17.8.0.md)

## 17.7.0 — Revisão, barra de edição e navegação

- Revisão do LanguageTool mostra categoria, trecho contextual destacado e gravidade dos achados; popovers externos mais adequados a telas estreitas.
- Transformações locais existentes disponíveis como ações opcionais da barra, sem mudar os padrões.
- Atalhos opcionais e desligados por padrão para Copilot: chat rápido, nova conversa e contexto da seleção; sem comandos autônomos.
- Nova seção pesquisável Novidades do Basic, categorias nos resultados e hierarquia visível nas configurações.
- Configurações, conteúdo das notas, dicionários locais e IDs de comandos preservados.

[Notas completas em português e inglês](docs/releases/17.7.0.md)

## 17.6.0 — Blocos editoriais reutilizáveis

- Novos formatos Markdown na barra de edição e no menu de contexto: quebra de cena, epígrafe com autoria, modelo de carta e versos/poesia.
- Preservação de seleções multilinha e das quebras de linha em epígrafes e poemas.
- Conteúdo portátil, sem HTML personalizado ou dependências externas.
- Configurações, dicionários locais, backups e IDs de comandos existentes preservados.

[Notas completas em português e inglês](docs/releases/17.6.0.md)

## 17.5.0 — LanguageTool avançado e refinamento da revisão

- Controles avançados do LanguageTool, incluindo modo rigoroso, filtros de regras/categorias, idiomas e variantes regionais.
- Preferências por nota via Frontmatter, incluindo `lt-ignore` e exclusões de caminhos.
- Seleção explícita entre integrações LanguageTool instaladas e melhor compatibilidade com configurações nativas.
- Sugestões e popovers responsivos, diagnósticos e refinamentos visuais.
- Preservadas as configurações existentes e os dicionários locais.

[Notas completas em português e inglês](docs/releases/17.5.0.md)

## 17.4.0 — Chat, toolbar e revisão gramatical

- Atalho de envio do chat configurável: Enter ou Ctrl/Cmd+Enter; Shift+Enter continua inserindo uma nova linha.
- Botões personalizados da toolbar e de grupos são exibidos somente quando o comando ainda está registrado no Obsidian.
- Revisão gramatical manual respeita a seleção atual e seus offsets exatos; sem seleção, mantém a janela limitada próxima ao cursor.
- Avisos de falha na revisão automática são limitados a um por nota a cada 15 minutos, reiniciam após uma verificação bem-sucedida e não ocultam cancelamentos.
- Guias em português e inglês sincronizados. Configurações existentes e IDs de comandos preservados.

[Notas completas em português e inglês](docs/releases/17.4.0.md)

## 17.3.0 — IA, navegação e homepage

- Histórico local de atividade da IA limitado a 50 entradas; exibe hora, função, provedor, estado e quantidade de caracteres, sem armazenar prompts, respostas ou chaves.
- Selecionadores do Basic agora aceitam Tab/Shift+Tab, além das setas e Home/End.
- Comandos para atualizar os widgets de todas as homepages abertas e fixar/desafixar a aba da homepage.
- Novo widget opcional de sessão de escrita, com projeto ativo, tempo, palavras e meta diária; pausar, retomar e encerrar continuam ações explícitas.
- Refinamentos visuais da homepage com foco acessível e respeito à preferência por movimento reduzido.
- Integração opcional com Companion 1.8.0, desligada por padrão; Basic resolve comandos no momento do uso e não lê chaves, endpoints, presets ou estado do plugin.
- Preservadas as configurações existentes, IDs de comandos, notas Markdown e compatibilidade com a conclusão nativa.

[Notas completas em português e inglês](docs/releases/17.3.0.md)

## 17.2.0 — Ferramentas narrativas e Longform

- Inserções rápidas para fichas de cena, voz de personagem, marcos narrativos, notas de revisão e diálogos fictícios.
- Nova aba Cena na barra lateral, com edição segura de propriedades narrativas.
- Verificação de cenas vazias e excluídas da compilação.
- Desfazer/refazer estrutural para operações de cena, limitado a 30 ações por sessão.
- Aplicação de modelos narrativos sem sobrescrever propriedades preenchidas.

[Notas completas em português e inglês](docs/releases/17.2.0.md)

## 17.1.0 — Desempenho e ferramentas nativas de escrita

- Menos trabalho ocioso no Explorer, progresso de leitura e calendário; filtros de eventos e busca de tarefas mais eficientes.
- Formatadores de calendário reutilizados, snapshots com menos gravações redundantes e estimativa de leitura compartilhada.
- Novas transformações locais: remover linhas repetidas, aparar espaços finais, comprimir espaços, dividir frases, juntar parágrafos e converter listas/tabelas Markdown.
- Nova paleta de formatação exclusiva dos comandos Basic e opções explícitas para abrir a homepage em nova aba ou substituir a aba atual.

[Notas completas em português e inglês](docs/releases/17.1.0.md)

# Changelog — Basic

## 17.0.0 — Ativação progressiva das integrações

- Registro das oito integrações opcionais em ciclos de idle após a restauração do workspace.
- Fallback de agendamento, isolamento de falhas, inicialização idempotente e cancelamento seguro no unload.
- Testes dedicados para sequência, fallback, callbacks repetidos, falhas e ciclo de vida.

[Notas completas em português e inglês](docs/releases/17.0.0.md)

## 16.5.0 — Desempenho, grandes cofres e runtime

- Cache de índices Longform e sugestões de autocomplete não bloqueantes, com yield ao event loop durante a indexação de cofres grandes.
- Página inicial seleciona um conjunto limitado de notas recentes; tempo de leitura usa debounce e cache.
- Revisão gramatical automática ignora trabalho quando não pode executar; dispositivos touch-first deixam de instalar listeners de hover.
- Cache compartilhado de views CodeMirror, enumeração única no fallback YAML/BookNav e widgets com menos atualizações redundantes de DOM.
- Menor CPU ociosa no watcher do LanguageTool externo; catálogo de integrações memoizado.
- Recuperação de rascunhos evita regravar arquivos quando o conteúdo serializado não mudou.
- Novo comando de diagnóstico `show-startup-profile` mede as fases de inicialização sem alterar a ordem de registro.

**Validação:** build reproduzível, bundle sincronizado, auditorias, lint CSS, metadados bilíngues e suíte de regressão aprovados no CI da PR #185. O perfil mede a inicialização; lazy loading real e benchmark físico Android/Desktop continuam pendentes.

[Notas completas em português e inglês](docs/releases/16.5.0.md)

## 16.1.2 — Correções da Timeline legada

- Preservação de datas, títulos e subtítulos multilinha, incluindo conteúdo após quebras HTML.
- Normalização de intervalos legados com `|`, `a`, `até` e `to`, mantendo os extremos cronológicos separados dos detalhes.
- Renderização e busca dos detalhes em cartões ramificados; regressões para layouts, ordenações e variantes `line`/`body`.

[Notas completas em português e inglês](docs/releases/16.1.2.md)

## 16.1.1 — Estabilidade, unificação interna e Timeline

- Ramificações na Timeline com suporte a intervalos legados `+ 1990 | 2010`, além dos campos `start` e `end`.

- Tratamento de falhas no salvamento de configurações e proteção de credenciais em erros de IA.
- Navegação por teclado unificada, datas locais e calendário com BOM; scanner único de tarefas.
- Auditoria CSS otimizada, cinco arquivos de regressão integrados e guias bilíngues atualizados.

[Notas completas em português e inglês](docs/releases/16.1.1.md)

## 16.1.0 — Configurações e atalhos de escrita

- Índice das configurações por categoria e busca navegável pelo teclado.
- Filtros e contagens de recursos, com prévia das alterações na configuração inicial.
- Atalho para retomar uma nota recente. Favoritos e recentes acompanham mudanças de pasta.
- Pastas configuráveis e opção de salvar em segundo plano na captura rápida e nas sessões de ideias.
- Rascunhos temporários com atalho de gravação, confirmação de descarte e proteção contra cópias duplicadas.
- Markdown em linha e imagens responsivas nos eventos da Timeline (PR #178).

[Notas completas em português e inglês](docs/releases/16.1.0.md)

## 16.0.1 — Build reproduzível e compatibilidade CSS

- Reconstrução independente dos arquivos distribuídos, incluindo o índice de configurações.
- CI remove os artefatos antes de compilar e compara os resultados com os arquivos versionados.
- Removido `text-justify:auto`; fallbacks de cor e altura separados por `@supports`; seletor Soundscapes usa sua classe existente.
- Mantidos o recuo de parágrafos e o Pandoc opcional, com esclarecimentos em SECURITY.md.

[Notas completas em português e inglês](docs/releases/16.0.1.md)

## 16.0.0 — Modernização do CSS e JavaScript

- 124 módulos JavaScript e 53 módulos CSS organizados por domínio, preservando ordem e IDs.
- Geometria e responsividade da Timeline, Homepage, Longform, Spaces, ferramentas de revisão e controles nativos.
- Proteção contra callbacks obsoletos, interceptadores de menu retidos e operações assíncronas após desativação.
- Redução de enumerações, leituras e atualizações redundantes; auditorias CSS/JS aprimoradas e regressões específicas.
- CI automatizado aprovado em duas rodadas; homologação em Obsidian desktop/Android e benchmark em dispositivo real permanecem pendentes.

[Notas completas em português e inglês](docs/releases/16.0.0.md)

## 15.2.0 — Timeline, blocos Markdown e tarefas

- Timeline narrativa responsiva, melhorias nos blocos Markdown e edição segura.
- Correções de chats, sumário, Flow, galeria, biblioteca e tarefas numeradas com parênteses.

[Notas completas em português e inglês](docs/releases/15.2.0.md)

## 15.1.0 — Ferramentas, modelos e painéis antigos

- Ferramentas de Escrita usa abas navegáveis pelo teclado, ações agrupadas e diálogos mais compactos. Variantes mantém a seleção do editor, e o histórico acompanha a troca de nota na mesma aba.
- As regras de modelos e os formulários de fichas se adaptam a painéis estreitos. Trocar a pasta de modelos atualiza as opções de cada regra na hora.
- O Dicionário reorganiza seletores em painéis estreitos. O catálogo de IA preserva o filtro e o foco ao atribuir um provedor.
- A revisão seletiva mantém o foco ao aceitar ou rejeitar alterações em lote. A barra do histórico de versões mantém os botões acessíveis em telas estreitas.

[Notas completas em português e inglês](docs/releases/15.1.0.md)

## 15.0.0 — Busca mais rápida e painéis compactos

- A busca na página inicial agrupa a digitação e reaproveita o texto normalizado de títulos, caminhos e cabeçalhos durante cada consulta.
- A Biblioteca filtra antes de ordenar e calcula o progresso uma vez por livro na ordenação. No celular, o seletor de Spaces monta a lista de coleções ao abrir.
- Os painéis usam espaçamentos e controles mais uniformes. Em painéis estreitos, os seletores de idioma da tradução se empilham para mostrar os nomes completos.

[Notas completas em português e inglês](docs/releases/15.0.0.md)

## 14.2.1 — Longform compacto no Android

- As cenas agora ficam em linhas únicas, com alça, título e menu de ações lado a lado.
- Corrigido o layout para painéis estreitos que colocava o botão `...` abaixo dos títulos e ampliava o espaço entre capítulos.
- Títulos longos são abreviados com reticências, enquanto controles de toque continuam com 44 px.
- CSS modular e `styles.css` sincronizados, com testes regressivos de layout mobile e desktop preservado.

## 14.2.0 — Capitulares e exportação de formatações

- Capitulares literárias por parágrafo com `{dropcap}` ou `{capitular}`, compatíveis com `{l}`, `{c}`, `{r}` e `{j}`, em leitura e Live Preview.
- Nova ação de capitular na barra de formatação e na paleta de comandos; preserva alinhamentos existentes.
- Exportação Pandoc traduz atributos e sintaxes Basic (sublinhado, spoiler, realces coloridos e spans) para classes e estilos reconhecidos; HTML autossuficiente e EPUB com CSS incorporado.
- A sintaxe em código, metadados YAML e listas não é alterada.
- DOCX, ODT, PDF, LaTeX e texto simples preservam conteúdo e estrutura, mas a aparência da capitular depende do suporte ao estilo no conversor e de modelos de exportação.
- Novos testes de compatibilidade para leitura, Markdown e exportação.


The README files describe current features and usage examples only. Release history belongs here and in GitHub Releases.

## 14.1.0 — LanguageTool, Visual Kit and writing workflows

- Keep LanguageTool suggestions on the correct note, discard stale responses and recheck edited passages after accepting a correction. Save connection settings together and test them with a sample sentence.
- Bundle Visual Kit on desktop for image annotation, rich paste and copy, and HTML notes. External image imports require opt-in. The quick annotation tool remains available on Android.
- Improve the Basic Tools chat controls, narrow Longform layouts and keyboard access to calendar time slots. Choose where to open the calendar.
- Add text-card Flow boards and an insert catalog, optional widescreen Explorer thumbnails, and saved reading progress for standalone books.
- Read local Better BibTeX bibliographies, configure which Zotero highlights appear on the homepage, and opt into simple Meta Bind fields and buttons. Reading styles support presets and searchable grayscale PDF export.

[Full release notes in English and Portuguese](docs/releases/14.1.0.md)

## 13.15.1 — Basic toolbar syntax and reversible smart typography

- Apply underline, superscript, subscript, text color and highlight with Basic's own syntax instead of HTML. Make spoiler available as a toolbar button and preserve saved desktop and mobile profiles.
- Convert two hyphens to an en dash and the third to an em dash, including at the start of a paragraph. Backspace immediately after conversion can restore literal hyphens for Markdown separators.
- Restore straight single and double quotes on immediate Backspace, removing the auto-inserted closing quote when present.

## 13.15.0 — Basic Tools, dedicated translators and reliable settings

- Review and incorporate PR #152: localized Basic Tools title, DeepL/Google Cloud/Microsoft/LibreTranslate connections and explicit language swapping, independent of AI providers.
- Show the chat provider/model, prepare editable writing shortcuts, discard pending answers while retaining newer drafts and reject blocked or interrupted provider responses.
- Preserve protected Markdown during dedicated translation and expose translator credentials, endpoint, region and sample action in settings search.
- Give mobile language swapping a 44 × 44 px touch target while keeping narrow panels within the viewport.
- Restore prior writing-profile settings when persistence fails, serialize profile actions and close Quick start safely during unload.
- Cancel pending mobile quick-read operations after Stop and restore Explorer visibility when its local filter is switched off.

## 13.14.0 — Homepage bookmark search and accumulated writing tools

- Search saved homepage websites by title, URL or group, across all bookmarks and without network access.
- Include the Longform review queue (13.11.0), local prose rhythm analysis (13.12.0) and safe task due-date editing (13.13.0), previously prepared without standalone releases.

## 13.10.2 — Mobile floating navigation clearance

- Separate the mobile status row from Obsidian's floating navigation pill so long indicators scroll without clipping the pill.
- Reserve bottom scrolling space on the homepage based on the visible navigation, even if Basic's status row is off.
- Keep the top formatting toolbar below the system safe area and visible native header.

## 13.10.1 — Horizontal tab icons and one scene collapse control

- Keep icons beside their labels in Longform, Basic AI and Settings, including on narrow mobile panes.
- Replace the two Longform hierarchy actions with one button that switches between Collapse all and Expand all. Top-level scenes remain visible.

## 13.10.0 — Story planning and compact mobile navigation

- Add the optional Longform Story Plan with a premise, one-paragraph outline, synopsis and treatment. Earlier edits flag later material for review without replacing it.
- Link setups, reinforcements and payoffs to existing scenes, check ordering and missing references in the active draft, and export a separate Markdown plan.
- Use compact icons for Longform actions and horizontally scrolling icon tabs in Longform, Basic AI and settings.
- Show a mobile status row under Obsidian's navigation, reusing available native items and adding Basic indicators as needed. Hide it while the keyboard is open and allow it to be switched off.

## 13.9.1 — Reliable task scans, speech cancellation and homepage clarity

- Exclude checkbox lines inside YAML properties, HTML/Obsidian comments and code fences from task scans; revalidate task eligibility before and during atomic checkbox writes.
- Report examined/total notes, unreadable files and scan/task limits; retain prior results with a warning if refresh fails and link to the existing search options.
- Cancel obsolete pending speech reads after Stop, disable, note/provider changes, unload or a newer request; keep local note speech on the current editor buffer and ignore stale failures.
- Preserve the complete speech-settings search index when callback conditions mention the same section ID as a settings panel.
- Keep formatting-toolbar callbacks inert after unload and redraw Snailkit's native fan once when restoring a moved task button.
- Incorporate PR #141: give the homepage title and logo more prominence while preserving centering, narrow layouts, custom images and long-title wrapping.

## 13.9.0 — Native tools and mobile plugin support

- Add native task date filters, priorities and previewed quick capture into an existing Markdown note, with concurrent-edit checks and no Snailkit dependency.
- Add native read-from-cursor using the current editor buffer while retaining Markdown exclusions, feature switches, character limits and selected-provider consent.
- Add explorer folder-focus context actions and an inline path/Show all control, preserving original files and decorations.
- Remove the Integrations & sync settings page; map saved routes to Advanced editing and keep voice, explorer and floating-control options beside their native features.
- Coordinate supported mobile floating controls and anchored popups with menus/dialogs; suspend secondary controls when no safe position exists and restore managed styles/state afterward.
- Keep passive mobile layout independent of the quick-actions master switch while retaining explicit compatibility opt-outs.
- Document each supported plugin in both READMEs and update bilingual support guides; recheck the supplied original files and record their hashes without bundling upstream code.

## 13.8.0 — Connected plugins and mobile compatibility

- Replace generic companion discovery with audited commands, native panel reuse, selected native preferences and per-plugin disable controls across nine integrations.
- Add explicit Ultimate Toolkit speech routing with owned-session controls and a separate online permission; keep Basic as the default and disclose the audited Google Translate transport.
- Connect Snailkit's public Tasks API and native Workbench tab; preserve concurrent task edits, native transfer rules and each plugin's settings lifecycle.
- Improve external LanguageTool editor targeting, independent settings and native suggestion actions; retain Basic's own checker and discard obsolete results.
- Arrange supported Toolkit/Snailkit mobile controls around detected obstacles, restore styles on disable and provide explorer icon priority without deleting preferences.
- Respect Visual Kit's desktop-only scope and Obsidian Git's initialized mobile backend; require explicit manual sync/network actions and retain external schedules.
- Review and incorporate PRs #136/#137: visual-only Longform arc dividers, stable en/em dashes, immediate/Space-triggered replacements and Backspace restoration, with additional draft/concurrency/IME protections.
- Incorporate PR #138: center homepage title/icon groups, stack them in narrow/mobile panes and retain custom-image and long-title support.
- Add bilingual usage documentation, pinned upstream source/license audit and behavioral regression coverage.

## 13.7.0 — Settings, first-run setup and mobile menus

- Organize 67 settings pages into nine task-based categories, with clear English/Portuguese names, searchable options before visiting a page, favorites and accessible keyboard navigation.
- Keep every configuration page available when its feature is off; preserve the existing 48 feature switches, saved IDs and user data.
- Add first-install Quick start with Essentials, Book writing, Study and Custom choices; provide explicit apply/later actions and a command to reopen it without resetting preferences.
- Fix settings lost after normalization, repeated typing or rendering in study, calendars, images, databases, numbering, book writing, media and voice; preserve calendar feed slots.
- Keep native mobile menus open by anchoring them to a visible element, waiting for parent-menu dismissal and suppressing duplicate activation; release temporary state when the menu closes.
- Add configurable typewriter position, independent following/highlighting/focus, a live preview and immediate cleanup when disabled.
- Rebuild grammar settings around manual/automatic checking, validated connections, masked credentials, optional account names and an explicit sample test; discard obsolete reviews and allow a fresh check while an old request is pending.
- Rewrite both READMEs and the installation/feature guides; retain compatibility syntax, existing notes and third-party credits.

## 13.6.0 — Visual interface polish across writing workflows

- Improve real-pane layouts in Settings, AI connections, homepage widgets, bookshelf cards, Dictionary, Translation, Assistant and Review.
- Wrap chapter titles and keep hierarchy visible; provide a compact section selector in narrow Project panes and accessible keyboard navigation in wider tabs.
- Restore Soundscapes action icons, hide unavailable actions and retain readable station selection while preserving local/custom-playlist controls.
- Keep recovery-list keyboard focus during background draft updates.
- Cancel stale Project metadata renders after selection changes, renames, view replacement or closing.
- Include PR #133's native desktop quote pairing, optional dialogue dashes and individual literal/regex rule editors; preserve pipes, multiline replacements and disabled rules.
- Step over existing typographic closing quotes, protect empty fenced-code lines and keep the previous regex rule when an edit is invalid.
- Preserve existing notes, settings and per-Space layouts; verify light/dark and desktop/narrow-window layouts in real Obsidian.

## 13.5.0 — Complete manuscript compilation and recovery discard

- Compile all chapters in the selected Longform draft independently of the editor display limit, and support single-note books from the command palette.
- Offer saved-file and current-writing sources; include compatible recovery drafts and native editor buffers, and block missing or conflicting chapters.
- Keep a frozen compilation preview with explicit refresh, complete chapter/word counts and safe creation of a separate Markdown export.
- Provide automatic chapter navigation blocks through a CodeMirror StateField so typing in a Longform scene does not crash the editor.
- Track recovery draft identities through note/folder renames so explicit discard removes the intended draft from primary and fallback stores, including while recovery is disabled.
- Add behavioral regression coverage, bilingual documentation and real Obsidian validation for manuscript compilation and renamed draft discard.

## 13.4.1 — Extraction and snapshot restore preservation

- Preserve complete extracted passages and captured notes instead of truncating their content at 100,000 characters.
- Verify the new extraction note before replacing the original selection, and preserve the source if its content, selection or note identity changes.
- Revalidate snapshot restore targets after saving the safety snapshot; reject concurrent editor or disk changes instead of replacing newer prose.
- Add behavioral regressions and bilingual release documentation for both preservation workflows.

## 13.4.0 — Longform draft recovery

- Keep local recovery copies of unsaved Longform chapter edits across plugin/application restarts, separate from manuscript files and settings.
- Recover a draft in continuous writing when its original base still matches; preserve conflicting drafts for review before editing that scene.
- Add a recovery center with previews, original-file status, non-overwriting Markdown copy export and explicit discard; expose it in commands, the Longform toolbar and settings.
- Serialize/debounce recovery writes, preserve a previous valid store and retain in-memory drafts on storage failure or size limits; never silently replace an unreadable recovery store.
- Keep edits typed during a scene save with their updated base, preserve recovery paths after renames and flush pending copies on normal plugin unload or application backgrounding.
- Leave temporary Session drafts unchanged; document local plaintext storage, backup timing, limits and recovery controls in English and Portuguese.

## 13.3.0 — Mobile Spaces and sidebar discovery

- Keep the mobile Spaces selector accessible with native tabs independently of the optional sidebar manager; add name filtering, dismissal controls and a command/quick-action chooser.
- Preserve distinct sidebar leaf instances, including Markdown notes and repeated view types; use actual panel titles and icons.
- Refresh tab discovery after panel additions, removals, replacements and native selection changes; resolve action menus from the current panel.
- Serialize Space transitions so rapid switches cannot restore an older layout after the selected Space; preserve Entire vault when opening the collections sidebar.
- Read the current editor buffer in mobile quick actions and avoid using an old Markdown selection after switching to a different document type.
- Add behavioral mobile regression coverage and bilingual usage/release documentation.

## 13.2.0 — Core workflows and manuscript preservation

- Integrate first-use configuration, filterable modules, local Markdown dictionary lookup and explicit AI/save actions from PR #127.
- Preserve protected Markdown and current editor text in note translation; support cancellation, recover failed chat drafts and verify review targets in split panes.
- Fix inline edits targeting adjacent identical blocks, reject stale edits and preserve valid fences around nested Markdown code.
- Recognize combining Unicode accents in repetition review and preserve wikilink aliases in beat-sheet parsing.
- Keep newer Longform edits as drafts when typing continues during a save.
- Serialize per-note snapshot index changes and preserve snapshot identities, review comments and drafts when folders are renamed.
- Exclude nested fenced code examples from the task Workbench without omitting actual tasks after the closing fence.
- Add behavioral regression coverage, a functional audit and version-specific release notes in the publication workflow.

## 13.1.0 — Writing tools and compact project navigation

- Add local repetition review for a selection or current note, with frequent and nearby matches.
- Add scene-card, character-voice, beat-sheet and editor-note blocks, insertion commands and safe inline source editing.
- Fix chapter title truncation in the actual nested Longform DOM, preserve accessible full titles and keep move actions in the menu.
- Prevent project area labels from breaking letter by letter; show icons in very narrow panes.
- Compact and center Basic's status host, inspired by Prism while using native theme tokens.

## 13.0.2 — Project panels and status controls

- Keep project tabs and chapter names readable in narrow panels.
- Reserve native button space beside the status bar and unify slim volume/width sliders.
- Scope status layout to Basic hosts and restore on unload.

## 13.0.1 — 720p usability, dragger and AI connections

- Improve homepage widget grid and resize hit targets so controls stay clickable in small panes.
- Restore reliable block dragging on desktop and optional long-press initiation on Android.
- Prevent character-by-character wrapping, oversized controls and stray toolbar scrollbars at 1280×720.
- Add compact settings navigation and contextual fuzzy search with typo and accent tolerance.
- Reorganize AI provider and model controls into a focused, responsive workspace with masked keys, on-demand checks, cached searchable model catalogs and per-purpose provider selection.
- Preserve all existing provider credentials and model IDs; no automatic connection probes.
- Add focused regression tests and synchronize the settings search source with the built bundle.

## 12.0.5 — Native Surfing, resizable widgets, timeline and desktop Dragger

- Mounts the native Surfing HeaderBar when the Surfing plugin is enabled, instead of maintaining an imitation search bar.
- Redesigns Web Bookmarks as responsive browser-like cards with compact icon actions.
- Adds desktop edge/corner resizing, snapping/free sizing, keyboard controls and per-Space frame persistence for Homepage widgets.
- Fixes Markdown timeline horizontal clipping, marker/rail alignment and theme distinctions.
- Repairs detached Dragger grip pointerdown on desktop; suppresses handles on blank editor lines.
- Audits outstanding Unique, Notion, Number and other suite parity in `docs/V12_0_5_INTEGRATION_GAPS.pt-BR.md`.

## 12.0.4 — Surfing browser-style homepage bar

- Replaced the redundant Vault/Web toggle with a sticky desktop address/search input at the very top of Home.
- Show the Surfing bar only when the external Surfing plugin is actually enabled; auto-refresh visibility after enable/disable without restarting Basic.
- Preserve the original fuzzy vault search separately and keep browser-style Enter-to-search, keyboard focus, and existing local web bookmarks.
- Remove obsolete selector styling and replace old explanatory settings with active-only Surfing search controls.
- Add automated integration and source regression tests to the full release pipeline.

## 12.0.3 — Surfing search and browser-style bookmarks

- Added a Web search mode to the existing homepage search bar, retaining fuzzy vault search.
- Routes desktop web pages to the optional Surfing plugin, then Obsidian Web Viewer or the external browser; mobile uses its system browser.
- Added search engine and browser destination settings within the existing Homepage settings page.
- Added an optional Web Bookmarks homepage widget with titles, groups, Lucide icons, reorder/edit/delete controls and command to capture the current web page.
- Keeps browser bookmarks distinct from local note favorites and supports per-Space widget visibility.
- Improved floating toolbar selection handling and independent desktop/mobile presentation options.
- Added regression coverage, bilingual documentation and rebuilt the release assets.

## 12.0.2 — Scoped Spaces and per-device toolbar

- Added local per-Space hiding and folder-root rendering in the native Explorer.
- Updated filtered Space collections to respect hidden folder descendants and folder renames.
- Preserved desktop Dragger handles while moving the pointer from content to grip.
- Limited floating toolbar to real selections and split desktop/mobile profiles.
- Folded suite/toolkit settings into the original tabs.
- Reviewed open issues and pull requests; added regression tests.

## 11.1.1 — Mobile sidebar and integrated Longform writing

- Moved continuous writing into the standard Longform project tabs, preserving scene order, source files, guarded saves, snapshots, editorial comments and manuscript compilation.
- Removed the redundant Longform Studio homepage widget and updated the bookshelf shortcut to use the same Longform workspace.
- Delayed all nested native mobile sidebar actions until their parent menu closes to prevent instant open-close behavior, retaining the original action targets.
- Added long-press actions on mobile sidebar icons: pin/unpin, close and close other unpinned panels. Pinned views stay first and are excluded from bulk close. A normal tap still switches views; scrolling cancels long-press.
- Improved generic panel naming in the sidebar (Longform, Homepage), added optional long-press toggle, mobile styling and regression tests. See docs/V11_1_1_MOBILE_LONGFORM.pt-BR.md.

## 11.1.0 — Number Suite and Notion view-builder expansion

- Added opt-in visual heading numbering for Live Preview using CodeMirror line decorations (non-destructive).
- Added independent CSS counters for Figure, Table, Equation and Code captions in Reading View, plus a navigable outline of headings, captions, footnotes and endnotes.
- Added a guided visual builder for existing Markdown database blocks, including views, columns, sorting, grouping, pagination limit and simple filters, with safe editor insertion and no implicit note or folder creation.
- Preserved existing database engine and supported Obsidian 1.11.4+, with module isolation, CSS, PT/EN docs and regression tests.
- Full Number Suite cross-reference/batch numbering, relational Notion databases, cloud sync and other integrations remain incomplete; see docs/V11_1_INTEGRATIONS_SCOPE.pt-BR.md.

## 11.0.0 — Longform Studio foundation and database workflow

- New source-preserving sequential chapter editor with guarded writes, snapshot integration and explicit save actions.
- Editorial review compares local snapshot lines and stores local per-note comments.
- Search note contents, names and frontmatter within book, Space or bounded vault scans; open matched source notes.
- Safe Markdown manuscript assembly with preview and non-overwriting new export files.
- Local compatibility diagnostics, bookshelf Studio shortcut and optional homepage widget.
- Extend Notion-style board with drag-and-drop and accessible selectors to update existing status groups with conflict protection.
- Add typed Markdown property editor with validation and user-confirmed changes.
- Add desktop/mobile responsive styling, PT/EN documentation and regression coverage.
- Scope limitation: these features are built as original modules; not all upstream capabilities have been ported. See docs/V11_SCOPE.pt-BR.md.

## 10.11.0 — Academic, database and numbering integrations

- Added an academic center based on the Unique Suite workflow, with user-triggered class capture, daily notes, local dated reminders and a Markdown timetable renderer. The existing Basic calendar and ICS feed modules are reused.
- Added Notion-inspired Markdown database views: list, gallery, calendar, timeline and chart, alongside table and board. Reuses Basic's formulas and relation rollups. New block `basic-suite-db` avoids conflict with the original plugin.
- Added conservative Number-inspired H1–H6 virtual numbering in Reading View, a navigable outline, recognized prefix removal and preview/confirmation before writing headings. Single-note changes use snapshots when available and exact file staleness checks.
- Independent module settings, guarded startup, responsive CSS and slash-menu starters. No additional ribbon icons, external network requests or automatic vault migrations.
- Added regression tests and a [Portuguese scope report](docs/V10_11_SUITES_SCOPE.pt-BR.md). These integrations are subsets, **not full compatibility with every function in the three original plugins**.
- README files remain dedicated to current capabilities and examples; this file is the only version history.

## 10.10.4 — Persistent collapsible mobile Spaces

- Move the Spaces selector out of the Explorer's temporary drawer contents and anchor it directly to the native mobile tab bar.
- Always show a compact, collapsible selector just above the sidebar tabs, displaying the currently selected Space.
- Expand to show Entire vault, saved Spaces, per-Space actions and Create/Manage controls; collapse automatically after selection.
- Restore the selector after native Android drawer header replacement, and keep it in place when switching sidebar tabs.
- Keep desktop behavior unchanged and disable Space-chip desktop drag gestures on mobile.
- Add regression coverage for tab switches, collapsible state, selected Space, header recreation and unload cleanup. No notes or saved Space configurations are modified.

## 10.10.3 — Sidebar and native menu stability

- Keep the Android tab button DOM stable across layout changes, preserving its active indicator and menu anchors.
- Observe mobile drawer DOM changes and remount the tab row if Obsidian replaces its header.
- Restore original Lucide icons or localized fallbacks for native Explorer actions in the Sidebar Manager menu.
- Open the native sort popup after the parent menu closes, and retain its hidden trigger as a laid-out anchor so it does not immediately dismiss.
- Add regression coverage for tab restoration, unchanged toolbar controls, native action icons and delayed sorting.

## 10.10.2 — Dragger desktop-only

- Disable the block Dragger completely on mobile. No drag handle, indicator, pointer or touch listeners, or Dragger-specific commands are registered on Android.
- Preserve the desktop Dragger with its existing settings. Remove the mobile long-press toggle and obsolete mobile handle styling.
- Add mobile activation regression coverage. Other editing features and all user settings are preserved.

## 10.10.1 — Android sidebar and Spaces dock repair

- Sidebar tabs now mount in the native mobile selector rather than creating another toolbar below it.
- Fixed mobile tab activation by using the drawer's native selectTabIndex and active state.
- Unified overflow and view actions under one menu with Spaces and vault access when available.
- Existing Spaces dock moves to the mobile drawer footer, outside File Explorer, and is no longer duplicated in two places.
- Reversible mobile controls, safe fallback when Obsidian internals differ, and regression tests for native tab switching and unload cleanup.

## 10.10.0 — Sidebars and editor width

- Sidebar Manager-inspired optional sidebar icon tabs, overflow, contextual action menu, local File Explorer filter and shared ordering settings for desktop/mobile, without moving native workspace leaves.
- Editor Width Slider-inspired desktop status control with default reset, settings controls and per-note YAML `editor-width` reading on desktop/mobile.
- Activation guarded in the existing optional module boundary, with cleanup on unload.
- No additional ribbon buttons or network calls. Features documented in README; change history stays here.

## 10.9.0 — Books, commands and interface

- Library: add standalone Markdown notes as books with fuzzy search; metadata from `banner`, `description` and `copyright`, with fallback cover properties.
- Reading progress: calculated automatically from Longform scene completion; optional `readingProgress` frontmatter for standalone notes. Removed the manual percentage field.
- Library: remove standalone books without deleting their Markdown notes.
- Command palette: remove redundant quick-actions and duplicate library-search/sorting commands.
- Explorer: reveal hidden files directly from the native sort menu.
- Settings: fuzzy vault pickers for Space folders/included files, mention folders and virtual-content template notes.
- Branding: plugin display name shortened to **Basic**.
- README EN/PT: removed version-by-version changelog and retained feature documentation and examples.
- UI: responsive book descriptions and copyright, slimmer scrollbars and edge fade in supported horizontal controls.

## 10.8.0 — Library and homepage fixes

- Rebuilt Longform library cards, fixed missing Books homepage widget, and matched filled favorite stars with the explorer.
- Related Notes remains a dedicated panel; Trash is a homepage-only widget.
- Restored advanced 10.7 integrations with guarded startup.

See the GitHub Releases page for earlier releases and detailed release assets.
